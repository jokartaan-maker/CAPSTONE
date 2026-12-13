<?php

namespace App\Http\Controllers\Api\Supervisor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\StoreNoteReplyRequest;
use App\Http\Requests\Supervisor\NoteIndexRequest;
use App\Http\Requests\Supervisor\StoreNoteRequest;
use App\Http\Requests\Supervisor\UpdateNoteRequest;
use App\Http\Resources\Supervisor\NoteReplyResource;
use App\Http\Resources\Supervisor\NoteResource;
use App\Models\NoteReply;
use App\Models\Submission;
use App\Models\SupervisorNote;
use App\Models\Task;
use App\Models\Team;
use App\Services\Notifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

// ملاحظات المشرف على فرقه: كتابة، تعديل، حذف، رد، إغلاق، إعادة فتح
class NoteController extends Controller
{
    private const WITH = ['team', 'submission.deadline', 'task', 'resolvedByStudent', 'resolvedBySupervisor'];

    // GET /api/supervisor/notes?team_id=&status=&priority=
    public function index(NoteIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();
        $teamIds = $this->myTeamIds($request);

        $notes = SupervisorNote::query()
            ->whereIn('team_id', $teamIds)
            ->with(self::WITH)
            ->withCount('replies')
            ->when($filters['team_id'] ?? null, fn ($q, $id) => $q->where('team_id', $id))
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->when($filters['priority'] ?? null, fn ($q, $priority) => $q->where('priority', $priority))
            ->ordered()
            ->get();

        $all = SupervisorNote::whereIn('team_id', $teamIds);

        return response()->json([
            'notes'   => NoteResource::collection($notes),
            'summary' => [
                'open'        => (clone $all)->where('status', 'open')->count(),
                'urgent_open' => (clone $all)->where('status', 'open')->where('priority', 'urgent')->count(),
                'resolved'    => (clone $all)->where('status', 'resolved')->count(),
            ],
        ]);
    }

    // POST /api/supervisor/teams/{teamId}/notes   { title, body, priority?, submission_id? | task_id? }
    public function store(StoreNoteRequest $request, int $teamId): JsonResponse
    {
        $team = Team::where('supervisor_id', $request->user()->id)->find($teamId);

        if (! $team) {
            return $this->notFound('الفريق غير موجود');
        }

        $data = $request->validated();

        if ($error = $this->checkLinks($data, $team->id)) {
            return $error;
        }

        $note = SupervisorNote::create([
            'team_id'       => $team->id,
            'supervisor_id' => $request->user()->id,
            'title'         => $data['title'],
            'body'          => $data['body'],
            'priority'      => $data['priority'] ?? 'normal',
            'submission_id' => $data['submission_id'] ?? null,
            'task_id'       => $data['task_id'] ?? null,
            'status'        => 'open',
        ]);

        // إشعار لكل أعضاء الفريق (أهمية الإشعار = أولوية الملاحظة)
        Notifier::toTeam($team, 'note', 'ملاحظة جديدة من المشرف: ' . $note->title,
            $request->user()->name, '/student/supervisor-notes/' . $note->id, $note->priority);

        return response()->json([
            'message' => 'تم إرسال الملاحظة إلى «' . $team->name . '»',
            'note'    => new NoteResource($note->load(self::WITH)->loadCount('replies')),
        ], 201);
    }

    // GET /api/supervisor/notes/{id}
    public function show(Request $request, int $id): JsonResponse
    {
        $note = $this->findMine($request, $id);

        if (! $note) {
            return $this->notFound();
        }

        return response()->json([
            'note' => new NoteResource($note->load(['replies.student', 'replies.supervisor'])),
        ]);
    }

    // PATCH /api/supervisor/notes/{id}   (title / body / priority / submission_id / task_id)
    public function update(UpdateNoteRequest $request, int $id): JsonResponse
    {
        $note = $this->findMine($request, $id);

        if (! $note) {
            return $this->notFound();
        }

        $data = $request->validated();

        if ($error = $this->checkLinks($data, $note->team_id)) {
            return $error;
        }

        // ربط جديد بأحدهما يلغي الآخر
        if (! empty($data['submission_id'])) {
            $data['task_id'] = null;
        }
        if (! empty($data['task_id'])) {
            $data['submission_id'] = null;
        }

        $note->update($data);

        return response()->json([
            'message' => 'تم تعديل الملاحظة',
            'note'    => new NoteResource($note->fresh(self::WITH)->loadCount('replies')),
        ]);
    }

    // DELETE /api/supervisor/notes/{id}   (فقط إذا لم يرد عليها أحد)
    public function destroy(Request $request, int $id): JsonResponse
    {
        $note = $this->findMine($request, $id);

        if (! $note) {
            return $this->notFound();
        }

        if ($note->replies()->exists()) {
            return $this->fail('لا يمكن حذف ملاحظة عليها ردود، يمكنك تعديلها أو إغلاقها');
        }

        $note->delete();

        return response()->json(['message' => 'تم حذف الملاحظة']);
    }

    // POST /api/supervisor/notes/{id}/replies   { body }
    public function reply(StoreNoteReplyRequest $request, int $id): JsonResponse
    {
        $note = $this->findMine($request, $id);

        if (! $note) {
            return $this->notFound();
        }

        if (! $note->isOpen()) {
            return $this->fail('الملاحظة مُعالَجة، أعد فتحها أولاً ثم رد');
        }

        $reply = NoteReply::create([
            'supervisor_note_id' => $note->id,
            'supervisor_id'      => $request->user()->id,
            'body'               => $request->validated('body'),
        ]);

        Notifier::toTeam($note->team, 'note', 'رد المشرف على ملاحظة: ' . $note->title,
            mb_strimwidth($reply->body, 0, 120, '…'), '/student/supervisor-notes/' . $note->id);

        return response()->json([
            'message' => 'تم إرسال الرد',
            'reply'   => new NoteReplyResource($reply->load(['student', 'supervisor'])),
        ], 201);
    }

    // PATCH /api/supervisor/notes/{id}/resolve
    public function resolve(Request $request, int $id): JsonResponse
    {
        $note = $this->findMine($request, $id);

        if (! $note) {
            return $this->notFound();
        }

        if (! $note->isOpen()) {
            return $this->fail('الملاحظة مُعالَجة بالفعل');
        }

        $note->update([
            'status'                    => 'resolved',
            'resolved_at'               => now(),
            'resolved_by_supervisor_id' => $request->user()->id,
            'resolved_by_student_id'    => null,
        ]);

        return response()->json([
            'message' => 'تم إغلاق الملاحظة',
            'note'    => new NoteResource($note->fresh(self::WITH)->loadCount('replies')),
        ]);
    }

    // PATCH /api/supervisor/notes/{id}/reopen   (المشرف فقط يعيد الفتح)
    public function reopen(Request $request, int $id): JsonResponse
    {
        $note = $this->findMine($request, $id);

        if (! $note) {
            return $this->notFound();
        }

        if ($note->isOpen()) {
            return $this->fail('الملاحظة مفتوحة بالفعل');
        }

        $note->update([
            'status'                    => 'open',
            'resolved_at'               => null,
            'resolved_by_supervisor_id' => null,
            'resolved_by_student_id'    => null,
        ]);

        return response()->json([
            'message' => 'تمت إعادة فتح الملاحظة',
            'note'    => new NoteResource($note->fresh(self::WITH)->loadCount('replies')),
        ]);
    }

    // ---------- دوال مساعدة ----------

    private function myTeamIds(Request $request)
    {
        return Team::where('supervisor_id', $request->user()->id)->pluck('id');
    }

    // الملاحظة يجب أن تكون على أحد فرقي، وإلا لا نكشف وجودها
    private function findMine(Request $request, int $id): ?SupervisorNote
    {
        return SupervisorNote::whereIn('team_id', $this->myTeamIds($request))->with(self::WITH)->find($id);
    }

    // التسليم/المهمة المربوطة يجب أن تكون من نفس الفريق
    private function checkLinks(array $data, int $teamId): ?JsonResponse
    {
        if (! empty($data['submission_id'])
            && ! Submission::where('team_id', $teamId)->whereKey($data['submission_id'])->exists()) {
            return $this->invalid('submission_id', 'التسليم المختار ليس من تسليمات هذا الفريق');
        }

        if (! empty($data['task_id'])
            && ! Task::where('team_id', $teamId)->whereKey($data['task_id'])->exists()) {
            return $this->invalid('task_id', 'المهمة المختارة ليست من مهام هذا الفريق');
        }

        return null;
    }

    private function invalid(string $field, string $message): JsonResponse
    {
        return response()->json(['message' => $message, 'errors' => [$field => [$message]]], 422);
    }

    private function fail(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 422);
    }

    private function notFound(string $message = 'الملاحظة غير موجودة'): JsonResponse
    {
        return response()->json(['message' => $message], 404);
    }
}
