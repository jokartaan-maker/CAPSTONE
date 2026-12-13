<?php

namespace App\Http\Controllers\Api\Supervisor;

use App\Http\Controllers\Controller;
use App\Models\AcademicTerm;
use App\Models\Deadline;
use App\Models\Submission;
use App\Models\Supervisor;
use App\Models\SupervisorNote;
use App\Models\Task;
use App\Models\Team;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

// لوحة المشرف: كل ما تحتاجه الصفحة الرئيسية في طلب واحد
class DashboardController extends Controller
{
    // GET /api/supervisor/dashboard
    public function show(Request $request): JsonResponse
    {
        /** @var Supervisor $supervisor */
        $supervisor = $request->user();
        $term       = AcademicTerm::current();

        // فرقي في الفصل الحالي (مع عدد الأعضاء)
        $teams = $term
            ? Team::where('supervisor_id', $supervisor->id)
                ->where('academic_term_id', $term->id)
                ->withCount(['members', 'externalMembers'])
                ->orderBy('id')
                ->get()
            : collect();

        $teamIds = $teams->pluck('id');

        return response()->json([
            'supervisor'           => [
                'id'             => $supervisor->id,
                'name'           => $supervisor->name,
                'greeting'       => $this->greeting() . '، ' . $supervisor->name,
                'academic_title' => $supervisor->academicTitleLabel(),
            ],
            'academic_term'        => $term?->name,
            'workload'             => $this->workload($supervisor, $teams),
            'teams_to_review'      => $this->teamsToReview($teams),
            'pending_submissions'  => $this->pendingSubmissions($teamIds),
            'notes_awaiting_reply' => $this->notesAwaitingReply($teamIds),
            'teams_need_attention' => $this->teamsNeedAttention($teams, $term),
            'next_deadline'        => $this->nextDeadline($teams, $term),
        ]);
    }

    // =====================================================================

    // عبء الإشراف: عدد فرقي من الطاقة + توزيعها حسب الحالة
    private function workload(Supervisor $supervisor, Collection $teams): array
    {
        $byStatus = $teams->countBy('status');

        return [
            'current_teams' => $teams->count(),
            'max_teams'     => $supervisor->max_teams,
            'free_slots'    => max(0, $supervisor->max_teams - $teams->count()),
            'forming'       => (int) ($byStatus['forming'] ?? 0),
            'active'        => (int) ($byStatus['active'] ?? 0),
            'rejected'      => (int) ($byStatus['rejected'] ?? 0),
        ];
    }

    // تحتاج قرارك: فرق قيد المراجعة (الأقدم أولاً)
    private function teamsToReview(Collection $teams): array
    {
        $forming = $teams->where('status', 'forming')->sortBy('created_at')->values();

        return [
            'count' => $forming->count(),
            'items' => $forming->map(fn (Team $team) => [
                'id'          => $team->id,
                'name'        => $team->name,
                'members'     => $team->occupiedSeats(),
                'capacity'    => $team->capacity,
                // هل يكفي عدد الأعضاء للاعتماد؟ (يساعد الواجهة على إظهار زر الاعتماد)
                'can_approve' => $team->occupiedSeats() >= Team::MIN_MEMBERS_TO_APPROVE,
                'created_at'  => $team->created_at?->toDateString(),
            ])->values(),
        ];
    }

    // تسليمات تنتظر التقييم: الإصدار الأحدث لكل فريق في كل مرحلة، غير مقيَّم وغير مُعاد
    private function pendingSubmissions(Collection $teamIds): array
    {
        $pending = Submission::with(['team:id,name', 'deadline:id,title'])
            ->whereIn('team_id', $teamIds)
            ->orderByDesc('version')
            ->get()
            ->groupBy(fn (Submission $s) => $s->team_id . '-' . $s->deadline_id)
            ->map->first()
            ->filter(fn (Submission $s) => $s->reviewStatus() === 'pending')
            ->sortBy(fn (Submission $s) => $s->submitted_at?->timestamp)   // الأقدم أولاً حتى لا يتأخر فريق
            ->values();

        return [
            'count' => $pending->count(),
            'items' => $pending->take(5)->map(fn (Submission $s) => [
                'id'           => $s->id,
                'team'         => ['id' => $s->team->id, 'name' => $s->team->name],
                'deadline'     => $s->deadline->title,
                'version'      => $s->version,
                'is_late'      => (bool) $s->is_late,
                'submitted_at' => $s->submitted_at?->toDateTimeString(),
                'waiting_days' => $s->submitted_at ? (int) $s->submitted_at->diffInDays(now()) : 0,
            ])->values(),
        ];
    }

    // ملاحظات مفتوحة آخر رد فيها من طالب: الطالب ينتظر جواب المشرف
    private function notesAwaitingReply(Collection $teamIds): array
    {
        // آخر رد على الملاحظة (استعلام فرعي يعمل على MariaDB و SQLite)
        $lastReply = fn (string $column) => "(select {$column} from note_replies
            where note_replies.supervisor_note_id = supervisor_notes.id
            order by note_replies.id desc limit 1)";

        $notes = SupervisorNote::with('team:id,name')
            ->whereIn('team_id', $teamIds)
            ->open()
            ->select('supervisor_notes.*')
            ->selectRaw($lastReply('student_id') . ' as last_reply_student_id')
            ->selectRaw($lastReply('created_at') . ' as last_reply_at')
            ->whereRaw($lastReply('student_id') . ' is not null')
            ->orderByRaw("case priority when 'urgent' then 1 when 'important' then 2 else 3 end")
            ->orderBy('last_reply_at')
            ->get();

        return [
            'count' => $notes->count(),
            'items' => $notes->take(5)->map(fn (SupervisorNote $note) => [
                'id'             => $note->id,
                'title'          => $note->title,
                'team'           => ['id' => $note->team->id, 'name' => $note->team->name],
                'priority'       => $note->priority,
                'priority_label' => $note->priorityLabel(),
                'last_reply_at'  => $note->last_reply_at,
            ])->values(),
        ];
    }

    // فرق تحتاج متابعة: عندها مهمة متأخرة، أو فاتها موعد تسليم دون أن ترفع شيئاً
    private function teamsNeedAttention(Collection $teams, ?AcademicTerm $term): array
    {
        // الفرق المرفوضة خارج المتابعة
        $teams = $teams->where('status', '!=', 'rejected');

        if (! $term || $teams->isEmpty()) {
            return ['count' => 0, 'items' => []];
        }

        $teamIds = $teams->pluck('id');

        // عدد المهام المتأخرة لكل فريق (استعلام واحد)
        $overdueTasks = Task::whereIn('team_id', $teamIds)
            ->where('status', '!=', 'done')
            ->whereNotNull('due_date')
            ->whereDate('due_date', '<', today())
            ->selectRaw('team_id, count(*) as total')
            ->groupBy('team_id')
            ->pluck('total', 'team_id');

        // المراحل التي انتهى موعدها في الفصل الحالي
        $pastDeadlines = Deadline::where('academic_term_id', $term->id)
            ->where('due_at', '<', now())
            ->orderBy('due_at')
            ->get(['id', 'title']);

        // أزواج (فريق-مرحلة) التي فيها تسليم واحد على الأقل
        $submitted = Submission::whereIn('team_id', $teamIds)
            ->whereIn('deadline_id', $pastDeadlines->pluck('id'))
            ->select('team_id', 'deadline_id')
            ->distinct()
            ->get()
            ->map(fn ($s) => $s->team_id . '-' . $s->deadline_id)
            ->flip();

        $items = $teams->map(function (Team $team) use ($overdueTasks, $pastDeadlines, $submitted) {
            $overdue = (int) ($overdueTasks[$team->id] ?? 0);
            $missed  = $pastDeadlines
                ->reject(fn ($d) => isset($submitted[$team->id . '-' . $d->id]))
                ->pluck('title')
                ->values();

            if ($overdue === 0 && $missed->isEmpty()) {
                return null;
            }

            $reasons = [];
            if ($overdue > 0) {
                $reasons[] = $overdue . ' مهمة متأخرة';
            }
            foreach ($missed as $title) {
                $reasons[] = 'لم يسلّم «' . $title . '»';
            }

            return [
                'id'                => $team->id,
                'name'              => $team->name,
                'overdue_tasks'     => $overdue,
                'missed_deadlines'  => $missed,
                'reasons'           => $reasons,
            ];
        })->filter()->values();

        return [
            'count' => $items->count(),
            'items' => $items,
        ];
    }

    // أقرب مرحلة تسليم لم ينتهِ موعدها + كم فريقاً من فرقي (غير المرفوضة) سلّم فيها
    private function nextDeadline(Collection $teams, ?AcademicTerm $term): ?array
    {
        if (! $term) {
            return null;
        }

        $deadline = Deadline::where('academic_term_id', $term->id)
            ->where('due_at', '>=', now())
            ->orderBy('due_at')
            ->first();

        if (! $deadline) {
            return null;
        }

        $teamIds = $teams->where('status', '!=', 'rejected')->pluck('id');

        $submittedCount = Submission::where('deadline_id', $deadline->id)
            ->whereIn('team_id', $teamIds)
            ->distinct()
            ->count('team_id');

        return [
            'id'              => $deadline->id,
            'title'           => $deadline->title,
            'due_at'          => $deadline->due_at->toDateTimeString(),
            'days_left'       => (int) now()->diffInDays($deadline->due_at),
            'teams_submitted' => $submittedCount,
            'teams_total'     => $teamIds->count(),
        ];
    }

    // تحية حسب الوقت المحلي في سوريا (التطبيق نفسه يعمل بتوقيت UTC)
    private function greeting(): string
    {
        $hour = (int) now('Asia/Damascus')->format('H');

        return $hour < 12 ? 'صباح الخير' : 'مساء الخير';
    }
}
