<?php

namespace App\Http\Controllers\Api\Committee;

use App\Http\Controllers\Controller;
use App\Http\Requests\Committee\EvaluateTeamRequest;
use App\Models\CommitteeMember;
use App\Models\FinalGrade;
use App\Models\PresentationEvaluation;
use App\Models\Team;
use App\Models\TeamMember;
use App\Services\GradeCalculator;
use App\Services\Notifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

// تقييم العرض النهائي: كل عضو يقيّم كل طالب وحده، والرئيس يعتمد العلامات النهائية
class EvaluationController extends Controller
{
    public function __construct(private readonly GradeCalculator $grades)
    {
    }

    // GET /api/committee/evaluations
    // الفرق المعتمدة في الفصل الحالي مع ملخص التقييم
    public function index(Request $request): JsonResponse
    {
        $memberId = $request->user()->id;
        $min      = (int) config('committee.min_evaluators');

        $teams = Team::inCurrentTerm()
            ->where('status', 'active')
            ->with(['members', 'externalMembers', 'supervisor:id,name', 'presentationEvaluations'])
            ->orderBy('name')
            ->get();

        $items = $teams->map(function (Team $team) use ($memberId, $min) {
            $byStudent = $team->presentationEvaluations->groupBy('student_id');

            return [
                'id'                     => $team->id,
                'name'                   => $team->name,
                'supervisor'             => $team->supervisor?->name,
                'members'                => $team->members->count(),
                'external_members'       => $team->externalMembers->count(),   // غير مسجّلين: يمنعون الاعتماد
                'supervisor_score'       => $this->grades->supervisor($team)['score'],
                // كم طالباً اكتمل تقييمه (عضوان على الأقل)
                'students_fully_evaluated' => $team->members->filter(
                    fn (TeamMember $m) => ($byStudent->get($m->student_id)?->count() ?? 0) >= $min
                )->count(),
                // كم طالباً قيّمتُه أنا
                'evaluated_by_me'        => $team->presentationEvaluations->where('committee_member_id', $memberId)->count(),
                'is_finalized'           => $team->isFinalized(),
                'finalized_at'           => $team->grades_finalized_at?->toDateTimeString(),
            ];
        })->values();

        return response()->json([
            'teams'   => $items,
            'summary' => [
                'teams'      => $items->count(),
                'finalized'  => $items->where('is_finalized', true)->count(),
                'remaining'  => $items->where('is_finalized', false)->count(),
            ],
            'rules'   => $this->rules(),
        ]);
    }

    // GET /api/committee/evaluations/teams/{teamId}
    // تفاصيل الفريق: علامة المشرف بالمراحل + تقييمات كل طالب + العلامة النهائية المتوقعة
    public function show(Request $request, int $teamId): JsonResponse
    {
        $team = $this->findTeam($teamId);

        if (! $team) {
            return $this->notFound();
        }

        if ($inactive = $this->notActive($team)) {
            return $inactive;
        }

        return response()->json($this->teamDetail($team, $request->user()));
    }

    // POST /api/committee/evaluations/teams/{teamId}
    // { evaluations: [ { student_id, presentation, technical, qa, feedback? }, ... ] }
    public function evaluate(EvaluateTeamRequest $request, int $teamId): JsonResponse
    {
        $team = $this->findTeam($teamId);

        if (! $team) {
            return $this->notFound();
        }

        if ($inactive = $this->notActive($team)) {
            return $inactive;
        }

        if ($team->isFinalized()) {
            return $this->fail('العلامات النهائية لهذا الفريق معتمدة، لا يمكن تعديل التقييم إلا بعد إلغاء الاعتماد من رئيس اللجنة');
        }

        $member = $request->user();
        $rows   = $request->validated('evaluations');

        DB::transaction(function () use ($rows, $team, $member) {
            foreach ($rows as $row) {
                // تقييم جديد، أو استبدال تقييمي السابق لنفس الطالب
                PresentationEvaluation::updateOrCreate(
                    [
                        'team_id'             => $team->id,
                        'student_id'          => $row['student_id'],
                        'committee_member_id' => $member->id,
                    ],
                    [
                        'presentation' => $row['presentation'],
                        'technical'    => $row['technical'],
                        'qa'           => $row['qa'],
                        'feedback'     => $row['feedback'] ?? null,
                    ],
                );
            }
        });

        return response()->json([
            'message' => 'تم حفظ تقييم ' . count($rows) . ' طالب في فريق «' . $team->name . '»',
        ] + $this->teamDetail($team->fresh(), $member));
    }

    // POST /api/committee/evaluations/teams/{teamId}/finalize   (رئيس اللجنة فقط)
    public function finalize(Request $request, int $teamId): JsonResponse
    {
        if ($denied = $this->chairOnly($request)) {
            return $denied;
        }

        $team = $this->findTeam($teamId);

        if (! $team) {
            return $this->notFound();
        }

        if ($inactive = $this->notActive($team)) {
            return $inactive;
        }

        if ($team->isFinalized()) {
            return $this->fail('العلامات النهائية لهذا الفريق معتمدة مسبقاً');
        }

        $detail = $this->teamDetail($team, $request->user());

        // شروط الاعتماد: لا تسليم بانتظار المشرف، وكل طالب قيّمه العدد الأدنى من الأعضاء
        if (! empty($detail['blockers'])) {
            return response()->json([
                'message'  => 'لا يمكن اعتماد العلامات بعد',
                'blockers' => $detail['blockers'],
            ], 422);
        }

        DB::transaction(function () use ($team, $detail, $request) {
            foreach ($detail['students'] as $student) {
                FinalGrade::create([
                    'team_id'          => $team->id,
                    'student_id'       => $student['id'],
                    'supervisor_score' => $detail['supervisor']['score'],
                    'committee_score'  => $student['committee_score'],
                    'final_score'      => $student['final_score'],
                    'passed'           => $student['passed'],
                    'evaluators_count' => $student['evaluators_count'],
                ]);
            }

            $team->update([
                'grades_finalized_at' => now(),
                'grades_finalized_by' => $request->user()->id,
            ]);
        });

        Notifier::toTeam($team, 'system', 'صدرت علامتك النهائية',
            'اعتمدت لجنة المشاريع العلامات النهائية لفريق «' . $team->name . '»', '/student/final-grade', 'important');

        return response()->json([
            'message' => 'تم اعتماد العلامات النهائية لفريق «' . $team->name . '»، ويستطيع الطلاب رؤيتها الآن',
        ] + $this->teamDetail($team->fresh(), $request->user()));
    }

    // POST /api/committee/evaluations/teams/{teamId}/reopen   (رئيس اللجنة فقط)
    public function reopen(Request $request, int $teamId): JsonResponse
    {
        if ($denied = $this->chairOnly($request)) {
            return $denied;
        }

        $team = $this->findTeam($teamId);

        if (! $team) {
            return $this->notFound();
        }

        if ($inactive = $this->notActive($team)) {
            return $inactive;
        }

        if (! $team->isFinalized()) {
            return $this->fail('العلامات النهائية لهذا الفريق غير معتمدة أصلاً');
        }

        DB::transaction(function () use ($team) {
            $team->finalGrades()->delete();
            $team->update(['grades_finalized_at' => null, 'grades_finalized_by' => null]);
        });

        return response()->json([
            'message' => 'تم إلغاء اعتماد العلامات، ويمكن تعديل التقييمات الآن',
        ] + $this->teamDetail($team->fresh(), $request->user()));
    }

    // =====================================================================

    // فريق في الفصل الحالي (التحقق من أنه معتمد يتم في كل إجراء عبر notActive)
    private function findTeam(int $id): ?Team
    {
        return Team::inCurrentTerm()->find($id);
    }

    // التقييم للفرق المعتمدة من المشرف فقط
    private function notActive(Team $team): ?JsonResponse
    {
        return $team->status === 'active'
            ? null
            : $this->fail('الفريق «' . $team->name . '» غير معتمد من المشرف (' . $team->statusLabel() . ')، لا يمكن تقييمه');
    }

    // كل بيانات شاشة تقييم الفريق (تُستخدم في العرض وبعد التقييم والاعتماد)
    private function teamDetail(Team $team, CommitteeMember $me): array
    {
        $team->load(['members.student', 'externalMembers', 'supervisor:id,name', 'presentationEvaluations.member', 'gradesFinalizedBy:id,name']);

        $min        = (int) config('committee.min_evaluators');
        $supervisor = $this->grades->supervisor($team);
        $byStudent  = $team->presentationEvaluations->groupBy('student_id');
        $blockers   = [];

        if ($supervisor['pending_count'] > 0) {
            $blockers[] = 'يوجد ' . $supervisor['pending_count'] . ' تسليم بانتظار تقييم المشرف';
        }

        // عضو بلا حساب لا يمكن تقييمه: يجب أن يسجّل أو يزيله القائد
        foreach ($team->externalMembers as $external) {
            $blockers[] = 'في الفريق عضو غير مسجّل (' . $external->name . ')، يجب أن يسجّل في المنصة أولاً';
        }

        $students = $team->members->map(function (TeamMember $membership) use ($byStudent, $supervisor, $me, $min, &$blockers) {
            $evaluations = $byStudent->get($membership->student_id, collect());
            $committee   = $this->grades->committee($evaluations);
            $final       = $committee === null ? null : $this->grades->final($supervisor['score'], $committee);

            if ($evaluations->count() < $min) {
                $blockers[] = 'الطالب ' . $membership->student->name . ' قيّمه ' . $evaluations->count() . ' من ' . $min . ' أعضاء على الأقل';
            }

            $mine = $evaluations->firstWhere('committee_member_id', $me->id);

            return [
                'id'               => $membership->student_id,
                'name'             => $membership->student->name,
                'role'             => $membership->role,
                'evaluators_count' => $evaluations->count(),
                'committee_score'  => $committee,
                'final_score'      => $final,
                'passed'           => $final === null ? null : $this->grades->passed($final),
                'my_evaluation'    => $mine ? $this->evaluationRow($mine, $me) : null,
                'evaluations'      => $evaluations->map(fn ($e) => $this->evaluationRow($e, $me))->values(),
            ];
        })->values();

        return [
            'team'       => [
                'id'           => $team->id,
                'name'         => $team->name,
                'supervisor'   => $team->supervisor?->name,
                'is_finalized' => $team->isFinalized(),
                'finalized_at' => $team->grades_finalized_at?->toDateTimeString(),
                'finalized_by' => $team->gradesFinalizedBy?->name,
            ],
            'supervisor'   => $supervisor,
            'students'     => $students,
            'external_members' => $team->externalMembers->map->toApi()->values(),
            'blockers'     => $blockers,
            'can_finalize' => $me->isChair() && ! $team->isFinalized() && empty($blockers),
            'rules'        => $this->rules(),
        ];
    }

    private function evaluationRow(PresentationEvaluation $evaluation, CommitteeMember $me): array
    {
        return [
            'member'       => $evaluation->member->name,
            'is_mine'      => $evaluation->committee_member_id === $me->id,
            'presentation' => $evaluation->presentation,
            'technical'    => $evaluation->technical,
            'qa'           => $evaluation->qa,
            'total'        => $evaluation->total(),
            'feedback'     => $evaluation->feedback,
            'updated_at'   => $evaluation->updated_at?->toDateTimeString(),
        ];
    }

    // قواعد التقييم كما تحتاجها الواجهة (المعايير، النسب، علامة النجاح)
    private function rules(): array
    {
        return [
            'criteria'          => collect(config('committee.evaluation_criteria'))
                ->map(fn ($c, $key) => ['key' => $key, 'label' => $c['label'], 'max' => $c['max']])
                ->values(),
            'min_evaluators'    => (int) config('committee.min_evaluators'),
            'supervisor_weight' => (int) config('committee.supervisor_weight'),
            'committee_weight'  => (int) config('committee.committee_weight'),
            'pass_mark'         => (int) config('committee.pass_mark'),
        ];
    }

    private function chairOnly(Request $request): ?JsonResponse
    {
        return $request->user()->isChair()
            ? null
            : response()->json(['message' => 'هذا الإجراء لرئيس اللجنة فقط'], 403);
    }

    private function fail(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 422);
    }

    private function notFound(): JsonResponse
    {
        return response()->json(['message' => 'الفريق غير موجود'], 404);
    }
}
