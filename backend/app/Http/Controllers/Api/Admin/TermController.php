<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreTermRequest;
use App\Http\Requests\Admin\UpdateTermRequest;
use App\Http\Resources\Admin\AcademicTermResource;
use App\Models\AcademicTerm;
use App\Services\SecurityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

// إدارة الفصول الدراسية: إضافة، تعديل، تحديد الفصل الحالي، حذف الفصل الفارغ
class TermController extends Controller
{
    private const COUNTS = ['ideas', 'teams', 'deadlines'];

    // GET /api/admin/terms
    public function index(): JsonResponse
    {
        $terms = AcademicTerm::withCount(self::COUNTS)
            ->orderByDesc('start_date')
            ->get();

        return response()->json([
            'terms'     => AcademicTermResource::collection($terms),
            'current'   => $terms->firstWhere('is_current', true)?->name,
            'semesters' => collect(AcademicTerm::SEMESTERS)
                ->map(fn ($label, $value) => ['value' => $value, 'label' => $label])
                ->values(),
        ]);
    }

    // POST /api/admin/terms   { academic_year, semester, start_date, end_date }
    // الفصل الجديد لا يصبح حالياً تلقائياً: التفعيل خطوة منفصلة
    public function store(StoreTermRequest $request): JsonResponse
    {
        $data = $request->validated();

        $term = AcademicTerm::create($data + [
            'name'       => AcademicTerm::buildName($data['semester'], $data['academic_year']),
            'is_current' => false,
        ]);

        return response()->json([
            'message' => 'تمت إضافة «' . $term->name . '»، ولتجعله الفصل الحالي استخدم التفعيل',
            'term'    => new AcademicTermResource($term->loadCount(self::COUNTS)),
        ], 201);
    }

    // PATCH /api/admin/terms/{id}   (أي حقل من حقول الإضافة)
    public function update(UpdateTermRequest $request, int $id): JsonResponse
    {
        $term = AcademicTerm::find($id);

        if (! $term) {
            return $this->notFound();
        }

        $data = $request->validated();

        if (empty($data)) {
            return response()->json(['message' => 'لم يتم إرسال أي حقل للتعديل'], 422);
        }

        $term->fill($data);
        // الاسم يُبنى من جديد إذا تغيّر النوع أو السنة
        $term->name = AcademicTerm::buildName($term->semester, $term->academic_year);
        $term->save();

        return response()->json([
            'message' => 'تم تعديل «' . $term->name . '»',
            'term'    => new AcademicTermResource($term->loadCount(self::COUNTS)),
        ]);
    }

    // POST /api/admin/terms/{id}/activate
    // فصل حالي واحد فقط: تفعيل فصل يلغي تفعيل السابق
    public function activate(int $id): JsonResponse
    {
        $term = AcademicTerm::find($id);

        if (! $term) {
            return $this->notFound();
        }

        if ($term->is_current) {
            return response()->json(['message' => '«' . $term->name . '» هو الفصل الحالي بالفعل'], 422);
        }

        $previous = AcademicTerm::current();

        DB::transaction(function () use ($term) {
            AcademicTerm::where('is_current', true)->update(['is_current' => false]);
            $term->update(['is_current' => true]);
        });

        SecurityLog::event('admin_action', ['action' => 'term_activate', 'target' => $term->name, 'by' => SecurityLog::actor()]);

        return response()->json([
            'message'  => 'أصبح «' . $term->name . '» هو الفصل الحالي',
            'previous' => $previous?->name,
            'term'     => new AcademicTermResource($term->fresh()->loadCount(self::COUNTS)),
        ]);
    }

    // DELETE /api/admin/terms/{id}
    public function destroy(int $id): JsonResponse
    {
        $term = AcademicTerm::withCount(self::COUNTS)->find($id);

        if (! $term) {
            return $this->notFound();
        }

        if ($term->is_current) {
            return response()->json(['message' => 'لا يمكن حذف الفصل الحالي، فعّل فصلاً آخر أولاً'], 422);
        }

        if ($term->ideas_count + $term->teams_count + $term->deadlines_count > 0) {
            return response()->json([
                'message' => "لا يمكن حذف «{$term->name}» لأن فيه بيانات: "
                    . "{$term->ideas_count} فكرة، {$term->teams_count} فريق، {$term->deadlines_count} مرحلة تسليم",
            ], 422);
        }

        $term->delete();

        SecurityLog::event('admin_action', ['action' => 'term_destroy', 'target' => $term->name, 'by' => SecurityLog::actor()]);

        return response()->json([
            'message' => 'تم حذف «' . $term->name . '»',
        ]);
    }

    private function notFound(): JsonResponse
    {
        return response()->json(['message' => 'الفصل الدراسي غير موجود'], 404);
    }
}
