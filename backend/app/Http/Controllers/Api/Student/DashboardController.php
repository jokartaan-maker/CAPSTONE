<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Models\AcademicTerm;
use App\Models\Deadline;
use App\Models\Idea;
use App\Models\JoinRequest;
use App\Models\Student;
use App\Models\Submission;
use App\Models\SupervisorNote;
use App\Models\Task;
use App\Models\Team;
use App\Models\TeamMember;
use App\Services\GradeCalculator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

// لوحة الطالب: كل ما تحتاجه الصفحة الرئيسية في طلب واحد
class DashboardController extends Controller
{
    // GET /api/student/dashboard
    public function show(Request $request): JsonResponse
    {
        /** @var Student $student */
        $student    = $request->user();
        $term       = AcademicTerm::current();
        $membership = $term ? $student->membershipInTerm($term->id) : null;

        $data = [
            'student'       => [
                'id'       => $student->id,
                'name'     => $student->name,
                'greeting' => $this->greeting() . '، ' . $student->name,
                'major'    => $student->major,
            ],
            'academic_term' => $term?->name,
            'has_team'      => $membership !== null,
        ];

        // الطالب في فريق ← لوحة الفريق، وإلا ← لوحة البداية
        $data += $membership
            ? $this->teamDashboard($student, $membership)
            : $this->noTeamDashboard($student, $term);

        return response()->json($data);
    }

    // =====================================================================
    //  طالب في فريق
    // =====================================================================

    private function teamDashboard(Student $student, TeamMember $membership): array
    {
        $team     = Team::with(['idea', 'supervisor'])->withCount(['members', 'externalMembers'])->find($membership->team_id);
        $isLeader = $membership->role === 'leader';

        return [
            'team'             => [
                'id'         => $team->id,
                'name'       => $team->name,
                'status'           => $team->status,
                'status_label'     => $team->statusLabel(),
                'rejection_reason' => $team->rejection_reason,
                'my_role'    => $membership->role,
                'is_leader'  => $isLeader,
                'members'    => $team->occupiedSeats(),            // المسجّلون + غير المسجّلين
                'capacity'   => $team->capacity,
                'idea'       => ['id' => $team->idea->id, 'code' => $team->idea->code, 'title' => $team->idea->title],
                'supervisor' => $team->supervisor?->name,
            ],
            'progress'         => $this->progress($team->id),
            'my_tasks'         => $this->myTasks($student, $team->id),
            'next_deadline'    => $this->nextDeadline($team),
            'notes'            => $this->notes($team->id),
            // العلامة النهائية: null حتى يعتمدها رئيس اللجنة
            'final_grade'      => app(GradeCalculator::class)->studentSummary($team, $student->id),
            'alerts'           => [
                // للقائد: طلبات انضمام تنتظر رده
                'pending_join_requests' => $isLeader
                    ? JoinRequest::where('team_id', $team->id)->pending()->requests()->count()
                    : null,
            ],
        ];
    }

    // نسبة الإنجاز: استعلام واحد يعدّ كل الحالات
    private function progress(int $teamId): array
    {
        $counts = Task::where('team_id', $teamId)
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $total = (int) $counts->sum();
        $done  = (int) ($counts['done'] ?? 0);

        return [
            'percent'     => $total === 0 ? 0 : (int) round($done * 100 / $total),
            'done'        => $done,
            'in_progress' => (int) ($counts['in_progress'] ?? 0),
            'todo'        => (int) ($counts['todo'] ?? 0),
            'total'       => $total,
        ];
    }

    // أقرب 5 مهام مسندة لي وغير منجزة (المتأخرة أولاً لأنها الأقدم موعداً)
    private function myTasks(Student $student, int $teamId): array
    {
        $query = Task::where('team_id', $teamId)
            ->where('assigned_to', $student->id)
            ->where('status', '!=', 'done');

        $tasks = (clone $query)
            ->orderByRaw('due_date is null')
            ->orderBy('due_date')
            ->limit(5)
            ->get();

        return [
            'open_count'    => (clone $query)->count(),
            'overdue_count' => (clone $query)->whereDate('due_date', '<', today())->count(),
            'items'         => $tasks->map(fn (Task $task) => [
                'id'             => $task->id,
                'title'          => $task->title,
                'status'         => $task->status,
                'status_label'   => $task->statusLabel(),
                'priority'       => $task->priority,
                'priority_label' => $task->priorityLabel(),
                'due_date'       => $task->due_date?->toDateString(),
                'is_overdue'     => $task->isOverdue(),
            ])->values(),
        ];
    }

    // أقرب مرحلة تسليم لم ينتهِ موعدها + حالة تسليم الفريق فيها
    private function nextDeadline(Team $team): ?array
    {
        $deadline = Deadline::where('academic_term_id', $team->academic_term_id)
            ->where('due_at', '>=', now())
            ->orderBy('due_at')
            ->first();

        if (! $deadline) {
            return null;
        }

        $latest = Submission::where('deadline_id', $deadline->id)
            ->where('team_id', $team->id)
            ->orderByDesc('version')
            ->first();

        return [
            'id'             => $deadline->id,
            'title'          => $deadline->title,
            'due_at'         => $deadline->due_at->toDateTimeString(),
            'days_left'      => (int) now()->diffInDays($deadline->due_at),
            'is_submitted'   => $latest !== null,
            'latest_version' => $latest?->version,
        ];
    }

    // ملخص ملاحظات المشرف + آخر ملاحظتين مفتوحتين (العاجلة أولاً)
    private function notes(int $teamId): array
    {
        $open = SupervisorNote::where('team_id', $teamId)->open();

        return [
            'open_count'   => (clone $open)->count(),
            'urgent_count' => (clone $open)->where('priority', 'urgent')->count(),
            'latest'       => (clone $open)->ordered()->limit(2)->get()->map(fn (SupervisorNote $note) => [
                'id'             => $note->id,
                'title'          => $note->title,
                'priority'       => $note->priority,
                'priority_label' => $note->priorityLabel(),
                'created_at'     => $note->created_at?->toDateString(),
            ])->values(),
        ];
    }

    // =====================================================================
    //  طالب بلا فريق
    // =====================================================================

    private function noTeamDashboard(Student $student, ?AcademicTerm $term): array
    {
        // الأفكار المعتمدة في الفصل الحالي التي لا فريق عليها بعد
        $availableIdeas = Idea::approved()->inCurrentTerm()->doesntHave('team')->count();

        // دعوات من فرق تنتظر ردي
        $invitations = JoinRequest::with('team.idea')
            ->where('student_id', $student->id)
            ->where('academic_term_id', $term?->id)
            ->pending()
            ->invitations()
            ->latest('id')
            ->get();

        // طلباتي المعلّقة
        $pendingRequests = JoinRequest::where('student_id', $student->id)
            ->where('academic_term_id', $term?->id)
            ->pending()
            ->requests()
            ->count();

        // حالة أفكاري المقترحة
        $myIdeas = Idea::where('proposed_by_student_id', $student->id)
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        return [
            'team'          => null,
            'message'       => 'لست في فريق بعد: أنشئ فريقاً على فكرة متاحة، أو انضم لفريق موجود',
            'available_ideas' => $availableIdeas,
            'alerts'        => [
                'pending_invitations' => $invitations->count(),
                'my_pending_requests' => $pendingRequests,
            ],
            'invitations'   => $invitations->map(fn (JoinRequest $invitation) => [
                'id'         => $invitation->id,
                'team'       => $invitation->team->name,
                'idea_title' => $invitation->team->idea?->title,
                'message'    => $invitation->message,
                'created_at' => $invitation->created_at?->toDateString(),
            ])->values(),
            'my_ideas'      => [
                'pending'  => (int) ($myIdeas['pending'] ?? 0),
                'approved' => (int) ($myIdeas['approved'] ?? 0),
                'rejected' => (int) ($myIdeas['rejected'] ?? 0),
            ],
        ];
    }

    // =====================================================================

    // تحية حسب الوقت المحلي في سوريا (التطبيق نفسه يعمل بتوقيت UTC)
    private function greeting(): string
    {
        $hour = (int) now('Asia/Damascus')->format('H');

        return $hour < 12 ? 'صباح الخير' : 'مساء الخير';
    }
}
