<?php

namespace App\Http\Controllers\Api\Committee;

use App\Http\Controllers\Controller;
use App\Http\Requests\Committee\StoreDeadlineRequest;
use App\Http\Requests\Committee\UpdateDeadlineRequest;
use App\Http\Resources\Committee\DeadlineResource;
use App\Models\AcademicTerm;
use App\Models\Deadline;
use App\Models\Submission;
use App\Models\Team;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

// إدارة مراحل التسليم في الفصل الحالي (كل أعضاء اللجنة)
class DeadlineController extends Controller
{
    // GET /api/committee/deadlines
    public function index(): JsonResponse
    {
        $deadlines = Deadline::inCurrentTerm()
            ->withCount('submissions')
            ->orderBy('due_at')
            ->get();

        $teamsTotal = $this->termTeams()->count();
        $latest     = $this->latestSubmissions($deadlines->pluck('id'));   // [deadline_id => [team_id => آخر إصدار]]

        $items = $deadlines->map(function (Deadline $deadline) use ($latest, $teamsTotal) {
            $byTeam = collect($latest[$deadline->id] ?? []);

            $resource = new DeadlineResource($deadline);
            $resource->extra = [
                'stats' => [
                    'teams_total'     => $teamsTotal,
                    'teams_submitted' => $byTeam->count(),
                    'pending'         => $byTeam->filter(fn ($s) => $s->reviewStatus() === 'pending')->count(),
                    'graded'          => $byTeam->filter(fn ($s) => $s->reviewStatus() === 'graded')->count(),
                    'returned'        => $byTeam->filter(fn ($s) => $s->reviewStatus() === 'returned')->count(),
                ],
            ];

            return $resource;
        });

        return response()->json([
            'deadlines' => $items,
            'summary'   => $this->scoreSummary(),
        ]);
    }

    // GET /api/committee/deadlines/{id}
    // تفاصيل المرحلة + حالة كل فريق فيها
    public function show(int $id): JsonResponse
    {
        $deadline = $this->findDeadline($id);

        if (! $deadline) {
            return $this->notFound();
        }

        $latest = collect($this->latestSubmissions(collect([$deadline->id]))[$deadline->id] ?? []);

        $teams = $this->termTeams()->with('supervisor:id,name')->orderBy('name')->get()
            ->map(function (Team $team) use ($latest) {
                /** @var Submission|null $submission */
                $submission = $latest->get($team->id);

                return [
                    'id'           => $team->id,
                    'name'         => $team->name,
                    'supervisor'   => $team->supervisor?->name,
                    'status'       => $submission ? $submission->reviewStatus() : 'not_submitted',
                    'status_label' => $submission ? $submission->reviewStatusLabel() : 'لم يسلّم',
                    'version'      => $submission?->version,
                    'is_late'      => $submission ? (bool) $submission->is_late : null,
                    'grade'        => $submission?->grade,
                    'submitted_at' => $submission?->submitted_at?->toDateTimeString(),
                ];
            })
            ->values();

        $resource = new DeadlineResource($deadline);
        $resource->extra = ['teams' => $teams];

        return response()->json([
            'deadline' => $resource,
        ]);
    }

    // POST /api/committee/deadlines   { title, description?, due_at, allow_late?, max_score }
    public function store(StoreDeadlineRequest $request): JsonResponse
    {
        $data = $request->validated();
        $term = AcademicTerm::current();

        if (! $term) {
            return response()->json(['message' => 'لا يوجد فصل دراسي فعّال حالياً'], 422);
        }

        // مجموع العلامات العظمى لا يتجاوز الحد
        if ($error = $this->scoreLimitError($data['max_score'])) {
            return $error;
        }

        $deadline = DB::transaction(function () use ($data, $term) {
            $deadline = Deadline::create([
                'academic_term_id' => $term->id,
                'title'            => $data['title'],
                'description'      => $data['description'] ?? null,
                'due_at'           => $data['due_at'],
                'allow_late'       => $data['allow_late'] ?? true,
                'max_score'        => $data['max_score'],
            ]);

            $this->reorder($term->id);

            return $deadline;
        });

        return response()->json([
            'message'  => 'تمت إضافة المرحلة «' . $deadline->title . '»',
            'deadline' => new DeadlineResource($deadline->fresh()->loadCount('submissions')),
            'summary'  => $this->scoreSummary(),
        ], 201);
    }

    // PATCH /api/committee/deadlines/{id}   (أي حقل من حقول الإضافة)
    public function update(UpdateDeadlineRequest $request, int $id): JsonResponse
    {
        $deadline = $this->findDeadline($id);

        if (! $deadline) {
            return $this->notFound();
        }

        $data = $request->validated();

        if (empty($data)) {
            return response()->json(['message' => 'لم يتم إرسال أي حقل للتعديل'], 422);
        }

        if (isset($data['max_score']) && $data['max_score'] !== $deadline->max_score) {
            // 1) مجموع العلامات (بدون هذه المرحلة) + العلامة الجديدة لا يتجاوز الحد
            if ($error = $this->scoreLimitError($data['max_score'], $deadline->id)) {
                return $error;
            }

            // 2) لا تنزل تحت أعلى علامة أُعطيت في هذه المرحلة
            $highestGrade = Submission::where('deadline_id', $deadline->id)->whereNotNull('graded_at')->max('grade');

            if ($highestGrade !== null && $data['max_score'] < $highestGrade) {
                return response()->json([
                    'message' => 'لا يمكن أن تكون العلامة العظمى أقل من أعلى علامة أُعطيت في هذه المرحلة (' . (float) $highestGrade . ')',
                    'errors'  => ['max_score' => ['يجب أن تكون ' . (float) $highestGrade . ' على الأقل']],
                ], 422);
            }
        }

        DB::transaction(function () use ($deadline, $data) {
            $deadline->update($data);

            if (isset($data['due_at'])) {
                $this->reorder($deadline->academic_term_id);
            }
        });

        return response()->json([
            'message'  => 'تم تعديل المرحلة «' . $deadline->title . '»',
            'deadline' => new DeadlineResource($deadline->fresh()->loadCount('submissions')),
            'summary'  => $this->scoreSummary(),
        ]);
    }

    // DELETE /api/committee/deadlines/{id}
    public function destroy(int $id): JsonResponse
    {
        $deadline = $this->findDeadline($id);

        if (! $deadline) {
            return $this->notFound();
        }

        // لا تُحذف مرحلة فيها تسليمات: ملفات الطلاب وعلاماتهم تبقى محفوظة
        if ($deadline->submissions()->exists()) {
            return response()->json([
                'message' => 'لا يمكن حذف مرحلة فيها تسليمات، يمكنك تعديلها بدلاً من ذلك',
            ], 422);
        }

        DB::transaction(function () use ($deadline) {
            $deadline->delete();
            $this->reorder($deadline->academic_term_id);
        });

        return response()->json([
            'message' => 'تم حذف المرحلة «' . $deadline->title . '»',
            'summary' => $this->scoreSummary(),
        ]);
    }

    // =====================================================================

    private function findDeadline(int $id): ?Deadline
    {
        return Deadline::inCurrentTerm()->withCount('submissions')->find($id);
    }

    // فرق الفصل الحالي التي تُتابع تسليماتها (بدون المرفوضة)
    private function termTeams()
    {
        return Team::inCurrentTerm()->where('status', '!=', 'rejected');
    }

    // آخر إصدار لكل فريق في كل مرحلة: [deadline_id => [team_id => Submission]]
    private function latestSubmissions(Collection $deadlineIds): array
    {
        return Submission::whereIn('deadline_id', $deadlineIds)
            ->orderByDesc('version')
            ->get()
            ->groupBy('deadline_id')
            ->map(fn (Collection $items) => $items->groupBy('team_id')->map->first())
            ->all();
    }

    // مجموع العلامات العظمى في الفصل الحالي والمتبقي منها
    private function scoreSummary(?int $exceptId = null): array
    {
        $max  = (int) config('committee.deadlines_max_total');
        $used = (int) Deadline::inCurrentTerm()
            ->when($exceptId, fn ($q) => $q->where('id', '!=', $exceptId))
            ->sum('max_score');

        return [
            'total_max_score' => $used,
            'max_total'       => $max,
            'remaining'       => max(0, $max - $used),
        ];
    }

    private function scoreLimitError(int $newScore, ?int $exceptId = null): ?JsonResponse
    {
        $summary = $this->scoreSummary($exceptId);

        if ($summary['total_max_score'] + $newScore <= $summary['max_total']) {
            return null;
        }

        return response()->json([
            'message' => 'مجموع العلامات العظمى للمراحل لا يتجاوز ' . $summary['max_total'] . '، والمتبقي ' . $summary['remaining'],
            'errors'  => ['max_score' => ['الحد الأقصى المتاح لهذه المرحلة ' . $summary['remaining']]],
        ], 422);
    }

    // ترتيب المراحل حسب الموعد تلقائياً (1، 2، 3 ...)
    private function reorder(int $termId): void
    {
        Deadline::where('academic_term_id', $termId)
            ->orderBy('due_at')
            ->orderBy('id')
            ->get()
            ->each(fn (Deadline $deadline, int $index) => $deadline->update(['sort_order' => $index + 1]));
    }

    private function notFound(): JsonResponse
    {
        return response()->json(['message' => 'المرحلة غير موجودة'], 404);
    }
}
