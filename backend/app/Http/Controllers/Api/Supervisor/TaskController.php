<?php

namespace App\Http\Controllers\Api\Supervisor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Supervisor\StoreTaskRequest;
use App\Http\Requests\Supervisor\TaskIndexRequest;
use App\Http\Requests\Supervisor\UpdateTaskRequest;
use App\Http\Resources\Supervisor\TaskResource;
use App\Models\Task;
use App\Models\Team;
use App\Services\Notifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

// مهام فرق المشرف: يرى كل المهام، وينشئ ويعدّل ويحذف مهامه هو فقط (لا يغيّر الحالة)
class TaskController extends Controller
{
    private const WITH = ['assignee', 'creatorStudent', 'creatorSupervisor'];

    // GET /api/supervisor/teams/{teamId}/tasks?status=&assignee=none|{id}&created=mine|team
    public function index(TaskIndexRequest $request, int $teamId): JsonResponse
    {
        $team = $this->findMyTeam($request, $teamId);

        if (! $team) {
            return $this->notFound('الفريق غير موجود');
        }

        $filters  = $request->validated();
        $assignee = $filters['assignee'] ?? null;
        $created  = $filters['created'] ?? null;

        $tasks = Task::query()
            ->where('team_id', $team->id)
            ->with(self::WITH)
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->when($assignee === 'none', fn ($q) => $q->whereNull('assigned_to'))
            ->when(is_numeric($assignee), fn ($q) => $q->where('assigned_to', (int) $assignee))
            ->when($created === 'mine', fn ($q) => $q->where('created_by_supervisor_id', $request->user()->id))
            ->when($created === 'team', fn ($q) => $q->whereNull('created_by_supervisor_id'))
            ->orderByRaw("status = 'done'")
            ->orderByRaw('due_date is null')
            ->orderBy('due_date')
            ->latest('id')
            ->get();

        return response()->json([
            'team'    => ['id' => $team->id, 'name' => $team->name],
            'tasks'   => TaskResource::collection($tasks),
            'summary' => $this->summary($team->id),
        ]);
    }

    // POST /api/supervisor/teams/{teamId}/tasks   { title, description?, assigned_to?, priority?, due_date? }
    public function store(StoreTaskRequest $request, int $teamId): JsonResponse
    {
        $team = $this->findMyTeam($request, $teamId);

        if (! $team) {
            return $this->notFound('الفريق غير موجود');
        }

        $data = $request->validated();

        $task = Task::create([
            'team_id'                  => $team->id,
            'title'                    => $data['title'],
            'description'              => $data['description'] ?? null,
            'assigned_to'              => $data['assigned_to'] ?? null,
            'priority'                 => $data['priority'] ?? 'medium',
            'status'                   => 'todo',
            'due_date'                 => $data['due_date'] ?? null,
            'created_by_supervisor_id' => $request->user()->id,
        ]);

        // إشعار للطالب المُسند إليه، أو للقائد إذا لم تُسند لأحد
        $body = 'من المشرف ' . $request->user()->name . ($task->due_date ? '، الموعد: ' . $task->due_date->toDateString() : '');
        $task->assigned_to
            ? Notifier::to($task->assignee, 'task', 'مهمة جديدة من المشرف: ' . $task->title, $body, '/student/team/tasks', 'important')
            : Notifier::toLeader($team, 'task', 'مهمة جديدة من المشرف لفريقك: ' . $task->title, $body, '/student/team/tasks', 'important');

        return response()->json([
            'message' => 'تم إنشاء المهمة لفريق «' . $team->name . '»',
            'task'    => new TaskResource($task->load(self::WITH)),
        ], 201);
    }

    // PATCH /api/supervisor/tasks/{id}   (مهامي فقط)
    public function update(UpdateTaskRequest $request, int $id): JsonResponse
    {
        $task = $this->findTaskInMyTeams($request, $id);

        if (! $task) {
            return $this->notFound();
        }

        if ($task->created_by_supervisor_id !== $request->user()->id) {
            return $this->forbidden('يمكنك تعديل المهام التي أنشأتها فقط');
        }

        $oldAssignee = $task->assigned_to;

        $task->update($request->validated());

        if ($task->assigned_to && $task->assigned_to !== $oldAssignee) {
            Notifier::to($task->assignee, 'task', 'المشرف أسند إليك مهمة: ' . $task->title,
                $task->due_date ? 'الموعد: ' . $task->due_date->toDateString() : null, '/student/team/tasks', 'important');
        }

        return response()->json([
            'message' => 'تم تعديل المهمة',
            'task'    => new TaskResource($task->fresh(self::WITH)),
        ]);
    }

    // DELETE /api/supervisor/tasks/{id}   (مهامي فقط)
    public function destroy(Request $request, int $id): JsonResponse
    {
        $task = $this->findTaskInMyTeams($request, $id);

        if (! $task) {
            return $this->notFound();
        }

        if ($task->created_by_supervisor_id !== $request->user()->id) {
            return $this->forbidden('يمكنك حذف المهام التي أنشأتها فقط');
        }

        $task->delete();

        return response()->json([
            'message' => 'تم حذف المهمة',
            'summary' => $this->summary($task->team_id),
        ]);
    }

    // ---------- دوال مساعدة ----------

    private function findMyTeam(Request $request, int $teamId): ?Team
    {
        return Team::where('supervisor_id', $request->user()->id)->find($teamId);
    }

    // المهمة يجب أن تكون في أحد فرقي، وإلا لا نكشف وجودها
    private function findTaskInMyTeams(Request $request, int $id): ?Task
    {
        return Task::whereIn('team_id', Team::where('supervisor_id', $request->user()->id)->pluck('id'))->find($id);
    }

    // ملخص الإنجاز: العدد حسب الحالة + المتأخرة + النسبة
    private function summary(int $teamId): array
    {
        $counts = Task::where('team_id', $teamId)
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $total = (int) $counts->sum();
        $done  = (int) ($counts['done'] ?? 0);

        return [
            'total'       => $total,
            'todo'        => (int) ($counts['todo'] ?? 0),
            'in_progress' => (int) ($counts['in_progress'] ?? 0),
            'done'        => $done,
            'overdue'     => Task::where('team_id', $teamId)
                ->where('status', '!=', 'done')
                ->whereDate('due_date', '<', today())
                ->count(),
            'progress'    => $total === 0 ? 0 : (int) round($done * 100 / $total),
        ];
    }

    private function forbidden(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 403);
    }

    private function notFound(string $message = 'المهمة غير موجودة'): JsonResponse
    {
        return response()->json(['message' => $message], 404);
    }
}
