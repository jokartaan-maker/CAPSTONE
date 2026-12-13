<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StatisticsRequest;
use App\Models\AcademicTerm;
use App\Models\CommitteeMember;
use App\Models\Deadline;
use App\Models\FinalGrade;
use App\Models\Idea;
use App\Models\Student;
use App\Models\Submission;
use App\Models\Supervisor;
use App\Models\Task;
use App\Models\Team;
use App\Models\TeamMember;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Collection;
use Symfony\Component\HttpFoundation\StreamedResponse;

// إحصائيات الإدارة: رابط لكل قسم، وكلها تقبل ?term_id= (الافتراضي: الفصل الحالي)
class StatisticsController extends Controller
{
    // GET /api/admin/statistics/people
    // الطلاب والمشرفون وأعضاء اللجنة
    public function people(StatisticsRequest $request): JsonResponse
    {
        return $this->respond($request, function (AcademicTerm $term) {
            $total    = Student::count();
            $withTeam = TeamMember::where('academic_term_id', $term->id)->distinct()->count('student_id');

            $supervisors = Supervisor::selectRaw('registration_status, count(*) as total')
                ->groupBy('registration_status')
                ->pluck('total', 'registration_status');

            return [
                'students'    => [
                    'total'        => $total,
                    'active'       => Student::where('is_active', true)->count(),
                    'inactive'     => Student::where('is_active', false)->count(),
                    'with_team'    => $withTeam,
                    'without_team' => max(0, $total - $withTeam),
                ],
                'supervisors' => [
                    'approved' => (int) ($supervisors['approved'] ?? 0),
                    'pending'  => (int) ($supervisors['pending'] ?? 0),
                    'rejected' => (int) ($supervisors['rejected'] ?? 0),
                    'inactive' => Supervisor::where('is_active', false)->count(),
                ],
                'committee'   => [
                    'active'   => CommitteeMember::where('is_active', true)->count(),
                    'inactive' => CommitteeMember::where('is_active', false)->count(),
                    'chair'    => CommitteeMember::where('role', 'chair')->value('name'),
                ],
            ];
        });
    }

    // GET /api/admin/statistics/majors
    // عدد الطلاب في كل قسم، وكم منهم في فرق هذا الفصل
    public function majors(StatisticsRequest $request): JsonResponse
    {
        return $this->respond($request, function (AcademicTerm $term) {
            $totals = Student::selectRaw('major, count(*) as total')->groupBy('major')->pluck('total', 'major');

            $inTeams = Student::whereHas('teamMemberships', fn ($q) => $q->where('academic_term_id', $term->id))
                ->selectRaw('major, count(*) as total')
                ->groupBy('major')
                ->pluck('total', 'major');

            return [
                'majors' => collect(config('students.majors'))->map(fn ($major) => [
                    'major'     => $major,
                    'students'  => (int) ($totals[$major] ?? 0),
                    'with_team' => (int) ($inTeams[$major] ?? 0),
                ])->values(),
            ];
        });
    }

    // GET /api/admin/statistics/ideas
    public function ideas(StatisticsRequest $request): JsonResponse
    {
        return $this->respond($request, function (AcademicTerm $term) {
            $ideas    = Idea::where('academic_term_id', $term->id);
            $byStatus = (clone $ideas)->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');
            $approved = (clone $ideas)->where('status', 'approved');

            return [
                'total'              => (clone $ideas)->count(),
                'pending'            => (int) ($byStatus['pending'] ?? 0),
                'approved'           => (int) ($byStatus['approved'] ?? 0),
                'rejected'           => (int) ($byStatus['rejected'] ?? 0),
                // المعتمدة: عليها فريق / متاحة لفريق جديد
                'approved_taken'     => (clone $approved)->has('team')->count(),
                'approved_available' => (clone $approved)->doesntHave('team')->count(),
                // مصدر الأفكار: اقتراحات الطلاب / بنك الأفكار
                'proposed_by_students' => (clone $ideas)->whereNotNull('proposed_by_student_id')->count(),
                'from_bank'            => (clone $ideas)->whereNull('proposed_by_student_id')->count(),
            ];
        });
    }

    // GET /api/admin/statistics/teams
    public function teams(StatisticsRequest $request): JsonResponse
    {
        return $this->respond($request, function (AcademicTerm $term) {
            $teams    = Team::where('academic_term_id', $term->id)->withCount(['members', 'externalMembers'])->get();
            $byStatus = $teams->countBy('status');

            return [
                'total'           => $teams->count(),
                'forming'         => (int) ($byStatus['forming'] ?? 0),
                'active'          => (int) ($byStatus['active'] ?? 0),
                'rejected'        => (int) ($byStatus['rejected'] ?? 0),
                'members_total'   => (int) $teams->sum(fn (Team $t) => $t->occupiedSeats()),
                'external_members' => (int) $teams->sum('external_members_count'),   // لم يسجّلوا بعد
                'average_members' => $teams->isEmpty() ? 0 : round($teams->avg(fn (Team $t) => $t->occupiedSeats()), 1),
                'full_teams'      => $teams->filter(fn (Team $t) => $t->occupiedSeats() >= $t->capacity)->count(),
            ];
        });
    }

    // GET /api/admin/statistics/supervisors-load
    // عبء كل مشرف مقبول: فرقه في الفصل ÷ طاقته (الأعلى عبئاً أولاً)
    public function supervisorsLoad(StatisticsRequest $request): JsonResponse
    {
        return $this->respond($request, function (AcademicTerm $term) {
            $supervisors = Supervisor::where('registration_status', 'approved')
                ->withCount(['teams as teams_count' => fn ($q) => $q->where('academic_term_id', $term->id)])
                ->get()
                ->map(fn (Supervisor $s) => [
                    'id'        => $s->id,
                    'name'      => $s->name,
                    'is_active' => $s->is_active,
                    'teams'     => (int) $s->teams_count,
                    'max_teams' => $s->max_teams,
                    'percent'   => $s->max_teams > 0 ? (int) round($s->teams_count * 100 / $s->max_teams) : 0,
                    'is_full'   => $s->teams_count >= $s->max_teams,
                ])
                ->sortByDesc('percent')
                ->values();

            return [
                'supervisors'    => $supervisors,
                'total_capacity' => (int) $supervisors->sum('max_teams'),
                'total_teams'    => (int) $supervisors->sum('teams'),
                'full_count'     => $supervisors->where('is_full', true)->count(),
            ];
        });
    }

    // GET /api/admin/statistics/submissions
    // لكل مرحلة: كم فريقاً سلّم، وحالة آخر إصدار لكل فريق
    public function submissions(StatisticsRequest $request): JsonResponse
    {
        return $this->respond($request, function (AcademicTerm $term) {
            $teamsTotal = Team::where('academic_term_id', $term->id)->where('status', '!=', 'rejected')->count();
            $deadlines  = Deadline::where('academic_term_id', $term->id)->orderBy('due_at')->get();

            // آخر إصدار لكل فريق في كل مرحلة
            $latest = Submission::whereIn('deadline_id', $deadlines->pluck('id'))
                ->orderByDesc('version')
                ->get()
                ->groupBy('deadline_id')
                ->map(fn (Collection $items) => $items->groupBy('team_id')->map->first());

            return [
                'teams_total' => $teamsTotal,
                'deadlines'   => $deadlines->map(function (Deadline $deadline) use ($latest, $teamsTotal) {
                    $items = collect($latest->get($deadline->id, []));

                    return [
                        'id'            => $deadline->id,
                        'title'         => $deadline->title,
                        'due_at'        => $deadline->due_at->toDateTimeString(),
                        'is_past'       => $deadline->due_at->isPast(),
                        'submitted'     => $items->count(),
                        'not_submitted' => max(0, $teamsTotal - $items->count()),
                        'pending'       => $items->filter(fn ($s) => $s->reviewStatus() === 'pending')->count(),
                        'graded'        => $items->filter(fn ($s) => $s->reviewStatus() === 'graded')->count(),
                        'returned'      => $items->filter(fn ($s) => $s->reviewStatus() === 'returned')->count(),
                        'late'          => $items->where('is_late', true)->count(),
                        'average_grade' => ($g = $items->filter(fn ($s) => $s->reviewStatus() === 'graded'))->isEmpty()
                            ? null
                            : round($g->avg('grade'), 2),
                        'max_score'     => $deadline->max_score,
                    ];
                })->values(),
            ];
        });
    }

    // GET /api/admin/statistics/tasks
    public function tasks(StatisticsRequest $request): JsonResponse
    {
        return $this->respond($request, function (AcademicTerm $term) {
            $tasks = Task::whereHas('team', fn ($q) => $q->where('academic_term_id', $term->id));

            $byStatus = (clone $tasks)->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');
            $total    = (int) $byStatus->sum();
            $done     = (int) ($byStatus['done'] ?? 0);

            return [
                'total'        => $total,
                'todo'         => (int) ($byStatus['todo'] ?? 0),
                'in_progress'  => (int) ($byStatus['in_progress'] ?? 0),
                'done'         => $done,
                'done_percent' => $total === 0 ? 0 : (int) round($done * 100 / $total),
                'overdue'      => (clone $tasks)->where('status', '!=', 'done')
                    ->whereNotNull('due_date')
                    ->whereDate('due_date', '<', today())
                    ->count(),
            ];
        });
    }

    // GET /api/admin/statistics/results
    // من العلامات المعتمدة فقط (final_grades)
    public function results(StatisticsRequest $request): JsonResponse
    {
        return $this->respond($request, function (AcademicTerm $term) {
            $activeTeams = Team::where('academic_term_id', $term->id)->where('status', 'active');
            $finalized   = (clone $activeTeams)->whereNotNull('grades_finalized_at')->count();

            $grades = FinalGrade::whereHas('team', fn ($q) => $q->where('academic_term_id', $term->id))
                ->pluck('final_score');

            $passMark = (float) config('committee.pass_mark');
            $passed   = $grades->filter(fn ($g) => $g >= $passMark)->count();

            // توزيع العلامات على شرائح
            $ranges = [[0, 49.99, 'أقل من 50'], [50, 59.99, '50 - 59'], [60, 69.99, '60 - 69'],
                       [70, 79.99, '70 - 79'], [80, 89.99, '80 - 89'], [90, 100, '90 - 100']];

            return [
                'teams_finalized'    => $finalized,
                'teams_pending'      => (clone $activeTeams)->count() - $finalized,
                'students_graded'    => $grades->count(),
                'passed'             => $passed,
                'failed'             => $grades->count() - $passed,
                'pass_rate'          => $grades->isEmpty() ? null : (int) round($passed * 100 / $grades->count()),
                'average'            => $grades->isEmpty() ? null : round($grades->avg(), 2),
                'highest'            => $grades->max(),
                'lowest'             => $grades->min(),
                'pass_mark'          => (int) $passMark,
                'distribution'       => collect($ranges)->map(fn ($r) => [
                    'range'    => $r[2],
                    'students' => $grades->filter(fn ($g) => $g >= $r[0] && $g <= $r[1])->count(),
                ])->values(),
            ];
        });
    }

    // GET /api/admin/statistics/final-grades/export
    // ملف CSV يفتح في Excel (UTF-8 مع BOM حتى يظهر العربي صحيحاً)
    public function exportFinalGrades(StatisticsRequest $request): StreamedResponse|JsonResponse
    {
        $term = $request->term();

        if (! $term) {
            return $this->noTerm();
        }

        $rows = FinalGrade::with(['student', 'team'])
            ->whereHas('team', fn ($q) => $q->where('academic_term_id', $term->id))
            ->get()
            ->sortBy([['team.name', 'asc'], ['student.name', 'asc']]);

        $filename = 'final-grades-' . str_replace(' ', '-', $term->academic_year . '-' . $term->semester) . '.csv';

        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");   // BOM
            fputcsv($out, ['اسم الطالب', 'الرقم الجامعي', 'الفريق', 'علامة المشرف', 'علامة اللجنة', 'العلامة النهائية', 'النتيجة']);

            foreach ($rows as $grade) {
                fputcsv($out, [
                    $grade->student->name,
                    $grade->student->university_number,
                    $grade->team->name,
                    $grade->supervisor_score,
                    $grade->committee_score,
                    $grade->final_score,
                    $grade->resultLabel(),
                ]);
            }

            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    // =====================================================================

    // رد موحّد: اسم الفصل + بيانات القسم
    private function respond(StatisticsRequest $request, callable $build): JsonResponse
    {
        $term = $request->term();

        if (! $term) {
            return $this->noTerm();
        }

        return response()->json([
            'term' => ['id' => $term->id, 'name' => $term->name, 'is_current' => $term->is_current],
        ] + $build($term));
    }

    private function noTerm(): JsonResponse
    {
        return response()->json(['message' => 'لا يوجد فصل دراسي حالي، حدّد الفصل بـ term_id'], 422);
    }
}
