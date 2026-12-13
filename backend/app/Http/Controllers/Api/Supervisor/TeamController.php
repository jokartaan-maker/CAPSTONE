<?php

namespace App\Http\Controllers\Api\Supervisor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Supervisor\RejectTeamRequest;
use App\Http\Requests\Supervisor\TeamIndexRequest;
use App\Http\Resources\Supervisor\TeamDetailResource;
use App\Http\Resources\Supervisor\TeamListResource;
use App\Models\Deadline;
use App\Models\Submission;
use App\Models\SupervisorNote;
use App\Models\Task;
use App\Models\Team;
use App\Services\Notifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

// فرق المشرف: القائمة، التفاصيل، الاعتماد، الرفض
class TeamController extends Controller
{
    // GET /api/supervisor/teams?status=&search=
    // فرقي في الفصل الحالي
    public function index(TeamIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();

        $teams = Team::query()
            ->where('supervisor_id', $request->user()->id)
            ->inCurrentTerm()
            ->with(['idea', 'leader.student'])
            ->withCount([
                'members',
                'externalMembers',
                'tasks',
                'tasks as done_tasks_count'       => fn ($q) => $q->where('status', 'done'),
                'supervisorNotes as open_notes_count' => fn ($q) => $q->where('status', 'open'),
            ])
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->when($filters['search'] ?? null, function ($q, $search) {
                $q->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                      ->orWhereHas('idea', fn ($i) => $i->where('title', 'like', "%{$search}%")
                                                        ->orWhere('code', 'like', "%{$search}%"));
                });
            })
            ->orderByRaw("case status when 'forming' then 1 when 'rejected' then 2 when 'active' then 3 else 4 end")   // ما يحتاج مراجعة أولاً
            ->latest('id')
            ->get();

        $all = Team::where('supervisor_id', $request->user()->id)->inCurrentTerm();

        return response()->json([
            'teams'   => TeamListResource::collection($teams),
            'summary' => [
                'total'     => (clone $all)->count(),
                'forming'   => (clone $all)->where('status', 'forming')->count(),
                'active'    => (clone $all)->where('status', 'active')->count(),
                'rejected'  => (clone $all)->where('status', 'rejected')->count(),
                'max_teams' => $request->user()->max_teams,
            ],
        ]);
    }

    // GET /api/supervisor/teams/{id}
    public function show(Request $request, int $id): JsonResponse
    {
        $team = $this->findMyTeam($request, $id);

        if (! $team) {
            return $this->notFound();
        }

        return response()->json(['team' => $this->detail($team)]);
    }

    // POST /api/supervisor/teams/{id}/approve
    public function approve(Request $request, int $id): JsonResponse
    {
        $team = $this->findMyTeam($request, $id);

        if (! $team) {
            return $this->notFound();
        }

        if ($team->status === 'active') {
            return $this->fail('الفريق معتمد بالفعل');
        }

        if ($team->status === 'closed') {
            return $this->fail('الفريق مغلق، لا يمكن اعتماده');
        }

        // الحد الأدنى يشمل الأعضاء غير المسجّلين
        if ($team->countMembers() < Team::MIN_MEMBERS_TO_APPROVE) {
            return $this->fail('لا يمكن اعتماد فريق فيه أقل من ' . Team::MIN_MEMBERS_TO_APPROVE . ' أعضاء');
        }

        $team->update([
            'status'           => 'active',
            'rejection_reason' => null,          // اعتماد بعد رفض سابق يمسح السبب
            'reviewed_at'      => now(),
        ]);

        Notifier::toTeam($team, 'team', 'اعتمد المشرف فريقك',
            $request->user()->name . ' اعتمد فريق «' . $team->name . '»، يمكنكم البدء بالعمل',
            '/student/my-team', 'important');

        return response()->json([
            'message' => 'تم اعتماد الفريق «' . $team->name . '»',
            'team'    => $this->detail($team->fresh()),
        ]);
    }

    // POST /api/supervisor/teams/{id}/reject   { reason }
    public function reject(RejectTeamRequest $request, int $id): JsonResponse
    {
        $team = $this->findMyTeam($request, $id);

        if (! $team) {
            return $this->notFound();
        }

        if ($team->status === 'rejected') {
            return $this->fail('الفريق مرفوض بالفعل');
        }

        if ($team->status === 'closed') {
            return $this->fail('الفريق مغلق، لا يمكن رفضه');
        }

        $team->update([
            'status'           => 'rejected',
            'rejection_reason' => $request->validated('reason'),
            'reviewed_at'      => now(),
        ]);

        Notifier::toTeam($team, 'team', 'رفض المشرف فريقك',
            'السبب: ' . $request->validated('reason'),
            '/student/my-team', 'urgent');

        return response()->json([
            'message' => 'تم رفض الفريق «' . $team->name . '»، وسيظهر سبب الرفض لأعضائه',
            'team'    => $this->detail($team->fresh()),
        ]);
    }

    // ---------- دوال مساعدة ----------

    // الفريق يجب أن يكون من فرق هذا المشرف، وإلا لا نكشف وجوده
    private function findMyTeam(Request $request, int $id): ?Team
    {
        return Team::where('supervisor_id', $request->user()->id)->find($id);
    }

    // تفاصيل الفريق مع ملخص المهام والتسليمات والملاحظات
    private function detail(Team $team): TeamDetailResource
    {
        $team->load(['idea', 'members.student', 'externalMembers', 'academicTerm']);

        // ملخص المهام: استعلام واحد
        $counts = Task::where('team_id', $team->id)
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');
        $total = (int) $counts->sum();
        $done  = (int) ($counts['done'] ?? 0);

        // آخر إصدار للفريق في كل مرحلة: استعلام واحد ثم تجميع
        $latestByDeadline = Submission::where('team_id', $team->id)
            ->orderByDesc('version')
            ->get()
            ->groupBy('deadline_id')
            ->map->first();

        $deadlines = Deadline::where('academic_term_id', $team->academic_term_id)
            ->orderBy('due_at')
            ->get()
            ->map(function (Deadline $deadline) use ($latestByDeadline) {
                $latest = $latestByDeadline->get($deadline->id);

                return [
                    'id'                => $deadline->id,
                    'title'             => $deadline->title,
                    'due_at'            => $deadline->due_at->toDateTimeString(),
                    'max_score'         => $deadline->max_score,
                    'submitted'         => $latest !== null,
                    'latest_submission' => $latest ? [
                        'id'            => $latest->id,
                        'version'       => $latest->version,
                        'original_name' => $latest->original_name,
                        'submitted_at'  => $latest->submitted_at?->toDateTimeString(),
                        'is_late'       => $latest->is_late,
                        'is_graded'     => $latest->isGraded(),
                        'grade'         => $latest->grade,
                    ] : null,
                ];
            })
            ->values();

        $notes = SupervisorNote::where('team_id', $team->id);

        $resource        = new TeamDetailResource($team);
        $resource->extra = [
            'progress'  => [
                'percent'     => $total === 0 ? 0 : (int) round($done * 100 / $total),
                'done'        => $done,
                'in_progress' => (int) ($counts['in_progress'] ?? 0),
                'todo'        => (int) ($counts['todo'] ?? 0),
                'total'       => $total,
                'overdue'     => Task::where('team_id', $team->id)
                    ->where('status', '!=', 'done')
                    ->whereDate('due_date', '<', today())
                    ->count(),
            ],
            'deadlines' => $deadlines,
            'notes'     => [
                'open'        => (clone $notes)->where('status', 'open')->count(),
                'urgent_open' => (clone $notes)->where('status', 'open')->where('priority', 'urgent')->count(),
                'resolved'    => (clone $notes)->where('status', 'resolved')->count(),
            ],
        ];

        return $resource;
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
