<?php

namespace App\Http\Controllers\Api\Committee;

use App\Http\Controllers\Controller;
use App\Http\Requests\Committee\IdeaIndexRequest;
use App\Http\Requests\Committee\VoteIdeaRequest;
use App\Http\Resources\Committee\IdeaDetailResource;
use App\Http\Resources\Committee\IdeaListResource;
use App\Models\AcademicTerm;
use App\Models\Idea;
use App\Models\IdeaVote;
use App\Services\Notifier;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

// مراجعة الأفكار بالتصويت: كل عضو صوت واحد (يستطيع تغييره)، والحالة تُحسب من الأصوات
class IdeaController extends Controller
{
    // GET /api/committee/ideas?status=&field=&search=&my_vote=
    public function index(IdeaIndexRequest $request): JsonResponse
    {
        $filters  = $request->validated();
        $memberId = $request->user()->id;

        $ideas = Idea::query()
            ->inCurrentTerm()
            ->with(['proposedBy', 'supervisor', 'votes'])
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->when($filters['field'] ?? null, fn ($q, $field) => $q->where('field', $field))
            ->when($filters['search'] ?? null, function ($q, $search) {
                $q->where(function ($q) use ($search) {
                    $q->where('title', 'like', "%{$search}%")
                      ->orWhere('code', 'like', "%{$search}%");
                });
            })
            ->when($filters['my_vote'] ?? null, function ($q, $myVote) use ($memberId) {
                $voted = fn ($v) => $v->where('committee_member_id', $memberId);

                $myVote === 'voted' ? $q->whereHas('votes', $voted) : $q->whereDoesntHave('votes', $voted);
            })
            // قيد المراجعة أولاً، ثم الأحدث
            ->orderByRaw("case status when 'pending' then 1 else 2 end")
            ->latest('id')
            ->get();

        // أعداد كل حالة في الفصل الحالي (بدون الفلاتر)
        $counts = Idea::inCurrentTerm()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        // أفكار قيد المراجعة لم أصوّت عليها بعد
        $awaitingMyVote = Idea::inCurrentTerm()
            ->where('status', 'pending')
            ->whereDoesntHave('votes', fn ($v) => $v->where('committee_member_id', $memberId))
            ->count();

        return response()->json([
            'ideas'   => IdeaListResource::collection($ideas),
            'summary' => [
                'pending'          => (int) ($counts['pending'] ?? 0),
                'approved'         => (int) ($counts['approved'] ?? 0),
                'rejected'         => (int) ($counts['rejected'] ?? 0),
                'awaiting_my_vote' => $awaitingMyVote,
                'votes_required'   => (int) config('committee.votes_required'),
            ],
        ]);
    }

    // GET /api/committee/ideas/{id}
    public function show(int $id): JsonResponse
    {
        $idea = $this->findIdea($id);

        if (! $idea) {
            return $this->notFound();
        }

        return response()->json([
            'idea' => $this->detail($idea),
        ]);
    }

    // POST /api/committee/ideas/{id}/vote   { vote: approve }  أو  { vote: reject, reason }
    public function vote(VoteIdeaRequest $request, int $id): JsonResponse
    {
        $data   = $request->validated();
        $member = $request->user();

        // أي HttpResponseException داخل الـ transaction تلغي الصوت تلقائياً (rollback) وتُرجع ردّها
        $result = DB::transaction(function () use ($id, $data, $member) {
            // قفل الفكرة: صوتان في نفس اللحظة لا يحسبان الحالة بشكل خاطئ
            $idea = Idea::inCurrentTerm()->with('team')->lockForUpdate()->find($id);

            if (! $idea) {
                throw new HttpResponseException($this->notFound());
            }

            $oldStatus = $idea->status;

            // تسجيل الصوت أو استبدال صوتي السابق
            IdeaVote::updateOrCreate(
                ['idea_id' => $idea->id, 'committee_member_id' => $member->id],
                ['vote' => $data['vote'], 'reason' => $data['reason'] ?? null],
            );

            $approve   = IdeaVote::where('idea_id', $idea->id)->where('vote', 'approve')->count();
            $reject    = IdeaVote::where('idea_id', $idea->id)->where('vote', 'reject')->count();
            $newStatus = Idea::statusFromVotes($approve, $reject);

            // فكرة عليها فريق يجب أن تبقى معتمدة
            if ($idea->team && $newStatus !== 'approved') {
                throw new HttpResponseException(response()->json([
                    'message' => 'على هذه الفكرة فريق «' . $idea->team->name . '»، لا يمكن أن يلغي صوتك اعتمادها',
                ], 422));
            }

            if ($newStatus !== $oldStatus) {
                $idea->update([
                    'status'      => $newStatus,
                    'approved_at' => $newStatus === 'approved' ? now() : null,
                    'reviewed_at' => $newStatus === 'pending' ? null : now(),
                ]);
            }

            return ['idea' => $idea, 'old' => $oldStatus, 'new' => $newStatus];
        });

        // حُسمت الفكرة (اعتُمدت أو رُفضت) ← إشعار لصاحبها إن كانت مقترحة من طالب
        if ($result['new'] !== $result['old'] && $result['new'] !== 'pending' && $result['idea']->proposed_by_student_id) {
            $approved = $result['new'] === 'approved';

            Notifier::to($result['idea']->proposedBy, 'idea',
                ($approved ? 'اعتُمدت فكرتك: ' : 'رُفضت فكرتك: ') . $result['idea']->title,
                $approved ? 'ظهرت فكرتك في بنك الأفكار، ويمكنك إنشاء فريق عليها' : 'يمكنك رؤية أسباب الرفض في أفكاري المقترحة',
                '/student/my-ideas', $approved ? 'important' : 'normal');
        }

        return response()->json([
            'message'        => $this->voteMessage($result['old'], $result['new']),
            'status_changed' => $result['old'] !== $result['new'],
            'idea'           => $this->detail($result['idea']->fresh()),
        ]);
    }

    // =====================================================================

    private function findIdea(int $id): ?Idea
    {
        return Idea::inCurrentTerm()->find($id);
    }

    // تفاصيل الفكرة مع عدد فرق المشرف في الفصل الحالي
    private function detail(Idea $idea): IdeaDetailResource
    {
        $idea->load(['proposedBy', 'supervisor', 'team', 'academicTerm', 'votes.member']);

        $resource = new IdeaDetailResource($idea);

        $term = AcademicTerm::current();
        $resource->supervisorTeams = ($idea->supervisor && $term)
            ? $idea->supervisor->teamsCountInTerm($term->id)
            : null;

        return $resource;
    }

    private function voteMessage(string $old, string $new): string
    {
        if ($old === $new) {
            return 'تم تسجيل صوتك، وحالة الفكرة ما زالت: ' . ['pending' => 'قيد المراجعة', 'approved' => 'معتمدة', 'rejected' => 'مرفوضة'][$new];
        }

        return [
            'approved' => 'تم تسجيل صوتك، واكتملت الأصوات: الفكرة معتمدة وظهرت في بنك الأفكار',
            'rejected' => 'تم تسجيل صوتك، واكتملت الأصوات: الفكرة مرفوضة',
            'pending'  => 'تم تسجيل صوتك، وعادت الفكرة إلى قيد المراجعة',
        ][$new];
    }

    private function notFound(): JsonResponse
    {
        return response()->json(['message' => 'الفكرة غير موجودة'], 404);
    }
}
