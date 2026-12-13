<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\NoteIndexRequest;
use App\Http\Requests\Student\StoreNoteReplyRequest;
use App\Http\Resources\Student\NoteReplyResource;
use App\Http\Resources\Student\SupervisorNoteResource;
use App\Models\AcademicTerm;
use App\Models\NoteReply;
use App\Models\SupervisorNote;
use App\Models\TeamMember;
use App\Services\Notifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupervisorNoteController extends Controller
{
    // العلاقات التي يحتاجها SupervisorNoteResource
    private const WITH = ['supervisor', 'submission.deadline', 'task', 'resolvedByStudent', 'resolvedBySupervisor'];

    // GET /api/student/team/notes?status=open|resolved&priority=
    public function index(NoteIndexRequest $request): JsonResponse
    {
        $membership = $this->myMembership($request);

        if (! $membership) {
            return $this->forbidden('لست عضواً في أي فريق');
        }

        $filters = $request->validated();

        $notes = SupervisorNote::query()
            ->where('team_id', $membership->team_id)
            ->with(self::WITH)
            ->withCount('replies')
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->when($filters['priority'] ?? null, fn ($q, $priority) => $q->where('priority', $priority))
            ->ordered()
            ->get();

        return response()->json([
            'notes'   => SupervisorNoteResource::collection($notes),
            'summary' => $this->summary($membership->team_id),
        ]);
    }

    // GET /api/student/team/notes/{id}
    // ملاحظة واحدة مع كل الردود
    public function show(Request $request, int $id): JsonResponse
    {
        $membership = $this->myMembership($request);
        $note       = $membership ? $this->findTeamNote($membership, $id) : null;

        if (! $note) {
            return $this->notFound('الملاحظة غير موجودة');
        }

        $note->load(['replies.student', 'replies.supervisor']);

        return response()->json([
            'note' => new SupervisorNoteResource($note),
        ]);
    }

    // POST /api/student/team/notes/{id}/replies   { body }
    // أي عضو في الفريق يرد على ملاحظة مفتوحة
    public function reply(StoreNoteReplyRequest $request, int $id): JsonResponse
    {
        $membership = $this->myMembership($request);
        $note       = $membership ? $this->findTeamNote($membership, $id) : null;

        if (! $note) {
            return $this->notFound('الملاحظة غير موجودة');
        }

        if (! $note->isOpen()) {
            return $this->fail('الملاحظة مُعالَجة، لا يمكن الرد عليها');
        }

        $reply = NoteReply::create([
            'supervisor_note_id' => $note->id,
            'student_id'         => $request->user()->id,
            'body'               => $request->validated('body'),
        ]);

        // إشعار للمشرف: الطالب ينتظر جوابه
        Notifier::to($note->supervisor, 'note', $request->user()->name . ' رد على ملاحظتك: ' . $note->title,
            mb_strimwidth($reply->body, 0, 120, '…'), '/supervisor/notes/' . $note->id);

        return response()->json([
            'message' => 'تم إرسال الرد',
            'reply'   => new NoteReplyResource($reply->load(['student', 'supervisor'])),
        ], 201);
    }

    // PATCH /api/student/team/notes/{id}/resolve
    // قائد الفريق يعلّم الملاحظة كمُعالَجة
    public function resolve(Request $request, int $id): JsonResponse
    {
        $membership = $this->myMembership($request);

        if (! $membership || $membership->role !== 'leader') {
            return $this->forbidden('تعليم الملاحظات كمُعالَجة متاح لقائد الفريق فقط');
        }

        $note = $this->findTeamNote($membership, $id);

        if (! $note) {
            return $this->notFound('الملاحظة غير موجودة');
        }

        if (! $note->isOpen()) {
            return $this->fail('الملاحظة مُعالَجة بالفعل');
        }

        $note->update([
            'status'                 => 'resolved',
            'resolved_at'            => now(),
            'resolved_by_student_id' => $request->user()->id,
        ]);

        return response()->json([
            'message' => 'تم تعليم الملاحظة كمُعالَجة',
            'note'    => new SupervisorNoteResource($note->fresh(self::WITH)->loadCount('replies')),
            'summary' => $this->summary($membership->team_id),
        ]);
    }

    // ---------- دوال مساعدة ----------

    private function myMembership(Request $request): ?TeamMember
    {
        $term = AcademicTerm::current();

        return $term ? $request->user()->membershipInTerm($term->id) : null;
    }

    // الملاحظة يجب أن تكون على فريق الطالب، وإلا لا نكشف وجودها
    private function findTeamNote(TeamMember $membership, int $id): ?SupervisorNote
    {
        return SupervisorNote::where('team_id', $membership->team_id)->with(self::WITH)->find($id);
    }

    private function summary(int $teamId): array
    {
        $base = SupervisorNote::where('team_id', $teamId);

        return [
            'open'        => (clone $base)->open()->count(),
            'urgent_open' => (clone $base)->open()->where('priority', 'urgent')->count(),
            'resolved'    => (clone $base)->where('status', 'resolved')->count(),
        ];
    }

    private function fail(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 422);
    }

    private function forbidden(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 403);
    }

    private function notFound(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 404);
    }
}
