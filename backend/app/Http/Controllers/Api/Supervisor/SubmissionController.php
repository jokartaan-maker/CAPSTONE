<?php

namespace App\Http\Controllers\Api\Supervisor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Supervisor\GradeSubmissionRequest;
use App\Http\Requests\Supervisor\ReturnSubmissionRequest;
use App\Http\Requests\Supervisor\SubmissionIndexRequest;
use App\Http\Resources\Supervisor\SubmissionResource;
use App\Models\Submission;
use App\Models\Team;
use App\Services\Notifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

// تقييم تسليمات فرق المشرف
class SubmissionController extends Controller
{
    private const DISK = 'local';
    private const WITH = ['team', 'deadline', 'uploader'];

    // GET /api/supervisor/submissions?status=pending|graded|returned&team_id=&deadline_id=
    // آخر إصدار لكل (فريق + مرحلة) من فرقي، وما ينتظر التقييم أولاً
    public function index(SubmissionIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();
        $teamIds = $this->myTeamIds($request);

        $latest = Submission::query()
            ->whereIn('team_id', $teamIds)
            ->when($filters['team_id'] ?? null, fn ($q, $id) => $q->where('team_id', $id))
            ->when($filters['deadline_id'] ?? null, fn ($q, $id) => $q->where('deadline_id', $id))
            ->with(self::WITH)
            ->orderByDesc('version')
            ->get()
            ->groupBy(fn (Submission $s) => $s->team_id . '-' . $s->deadline_id)   // كل فريق في كل مرحلة
            ->map->first()                                                          // الإصدار الأحدث فقط
            ->values();

        $summary = [
            'pending'  => $latest->filter(fn ($s) => $s->reviewStatus() === 'pending')->count(),
            'graded'   => $latest->filter(fn ($s) => $s->reviewStatus() === 'graded')->count(),
            'returned' => $latest->filter(fn ($s) => $s->reviewStatus() === 'returned')->count(),
        ];

        $items = $latest
            ->when($filters['status'] ?? null, fn ($c, $status) => $c->filter(fn ($s) => $s->reviewStatus() === $status))
            // الترتيب: بانتظار التقييم أولاً (الأقدم رفعاً أولاً)، ثم المعادة، ثم المقيّمة
            ->sortBy(fn ($s) => [['pending' => 0, 'returned' => 1, 'graded' => 2][$s->reviewStatus()], $s->submitted_at?->timestamp])
            ->values();

        return response()->json([
            'submissions' => SubmissionResource::collection($items),
            'summary'     => $summary,
        ]);
    }

    // GET /api/supervisor/submissions/{id}
    // تسليم واحد + كل إصدارات نفس الفريق في نفس المرحلة
    public function show(Request $request, int $id): JsonResponse
    {
        $submission = $this->findMine($request, $id);

        if (! $submission) {
            return $this->notFound();
        }

        $versions = Submission::where('team_id', $submission->team_id)
            ->where('deadline_id', $submission->deadline_id)
            ->with(self::WITH)
            ->orderByDesc('version')
            ->get();

        return response()->json([
            'submission' => new SubmissionResource($submission->load(self::WITH)),
            'is_latest'  => $versions->first()->id === $submission->id,
            'versions'   => SubmissionResource::collection($versions),
        ]);
    }

    // GET /api/supervisor/submissions/{id}/download
    public function download(Request $request, int $id): StreamedResponse|JsonResponse
    {
        $submission = $this->findMine($request, $id);

        if (! $submission || ! Storage::disk(self::DISK)->exists($submission->file_path)) {
            return $this->notFound('الملف غير موجود');
        }

        return Storage::disk(self::DISK)->download($submission->file_path, $submission->original_name);
    }

    // POST /api/supervisor/submissions/{id}/grade   { grade, feedback }
    // تقييم جديد أو تعديل تقييم سابق
    public function grade(GradeSubmissionRequest $request, int $id): JsonResponse
    {
        $submission = $this->findMine($request, $id);

        if (! $submission) {
            return $this->notFound();
        }

        if (! $this->isLatest($submission)) {
            return $this->fail('يمكن تقييم آخر إصدار فقط، هذا إصدار قديم');
        }

        if ($submission->isReturned()) {
            return $this->fail('أعدت هذا التسليم للتعديل، انتظر إصداراً جديداً من الفريق');
        }

        if ($submission->team->isFinalized()) {
            return $this->fail('اعتمدت اللجنة العلامات النهائية لهذا الفريق، لا يمكن تعديل التقييم');
        }

        // الحد الأعلى للعلامة = العلامة العظمى للمرحلة
        $max   = $submission->deadline->max_score ?? 100;
        $grade = (float) $request->validated('grade');

        if ($grade > $max) {
            return response()->json([
                'message' => "العلامة يجب ألا تزيد عن {$max}",
                'errors'  => ['grade' => ["العلامة يجب ألا تزيد عن {$max}"]],
            ], 422);
        }

        $wasGraded = $submission->isGraded();

        $submission->update([
            'grade'     => $grade,
            'feedback'  => $request->validated('feedback'),
            'graded_by' => $request->user()->id,
            'graded_at' => now(),                 // عند التعديل: وقت آخر تعديل
        ]);

        Notifier::toTeam($submission->team, 'submission',
            ($wasGraded ? 'عُدّل تقييم: ' : 'قُيّم تسليم: ') . $submission->deadline->title,
            'العلامة: ' . (float) $grade . ' من ' . $max, '/student/reports/' . $submission->deadline_id);

        return response()->json([
            'message'    => $wasGraded ? 'تم تعديل التقييم' : 'تم تقييم التسليم',
            'submission' => new SubmissionResource($submission->fresh(self::WITH)),
        ]);
    }

    // POST /api/supervisor/submissions/{id}/return   { reason }
    // إعادة للتعديل: تُلغى العلامة، ويستطيع الفريق رفع إصدار جديد (حتى بعد الموعد)
    public function returnForRevision(ReturnSubmissionRequest $request, int $id): JsonResponse
    {
        $submission = $this->findMine($request, $id);

        if (! $submission) {
            return $this->notFound();
        }

        if (! $this->isLatest($submission)) {
            return $this->fail('يمكن إعادة آخر إصدار فقط');
        }

        if ($submission->isReturned()) {
            return $this->fail('التسليم مُعاد للتعديل بالفعل');
        }

        if ($submission->team->isFinalized()) {
            return $this->fail('اعتمدت اللجنة العلامات النهائية لهذا الفريق، لا يمكن إعادة التسليم');
        }

        $submission->update([
            'grade'         => null,
            'feedback'      => null,
            'graded_by'     => null,
            'graded_at'     => null,
            'returned_at'   => now(),
            'return_reason' => $request->validated('reason'),
        ]);

        Notifier::toTeam($submission->team, 'submission', 'أُعيد تسليم للتعديل: ' . $submission->deadline->title,
            'السبب: ' . $request->validated('reason'), '/student/reports/' . $submission->deadline_id, 'urgent');

        return response()->json([
            'message'    => 'تمت إعادة التسليم للتعديل، ويستطيع الفريق رفع إصدار جديد',
            'submission' => new SubmissionResource($submission->fresh(self::WITH)),
        ]);
    }

    // ---------- دوال مساعدة ----------

    // أرقام فرق هذا المشرف في الفصل الحالي
    private function myTeamIds(Request $request)
    {
        return Team::where('supervisor_id', $request->user()->id)->inCurrentTerm()->pluck('id');
    }

    // التسليم يجب أن يكون لأحد فرقي، وإلا لا نكشف وجوده
    private function findMine(Request $request, int $id): ?Submission
    {
        return Submission::whereIn('team_id', $this->myTeamIds($request))->with('deadline')->find($id);
    }

    private function isLatest(Submission $submission): bool
    {
        return ! Submission::where('team_id', $submission->team_id)
            ->where('deadline_id', $submission->deadline_id)
            ->where('version', '>', $submission->version)
            ->exists();
    }

    private function fail(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 422);
    }

    private function notFound(string $message = 'التسليم غير موجود'): JsonResponse
    {
        return response()->json(['message' => $message], 404);
    }
}
