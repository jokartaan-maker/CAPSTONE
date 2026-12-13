<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StudentIndexRequest;
use App\Http\Requests\Admin\UpdateStudentRequest;
use App\Http\Resources\Admin\StudentResource;
use App\Models\AcademicTerm;
use App\Models\Idea;
use App\Models\Student;
use App\Models\Team;
use App\Services\GradeCalculator;
use App\Services\SecurityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

// إدارة الطلاب: عرض، تعديل البيانات، التفعيل والتعطيل (لا يوجد حذف)
class StudentController extends Controller
{
    // GET /api/admin/students?major=&study_year=&has_team=&is_active=&search=
    public function index(StudentIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();
        $termId  = AcademicTerm::current()?->id;

        // عضوية الطالب في الفصل الحالي فقط
        $inTerm = fn ($q) => $q->where('academic_term_id', $termId);

        $students = Student::query()
            ->with(['teamMemberships' => fn ($q) => $inTerm($q)->with('team')])
            ->when($filters['major'] ?? null, fn ($q, $m) => $q->where('major', $m))
            ->when($filters['study_year'] ?? null, fn ($q, $y) => $q->where('study_year', $y))
            ->when(isset($filters['is_active']), fn ($q) => $q->where('is_active', (bool) $filters['is_active']))
            ->when(isset($filters['has_team']), fn ($q) => $filters['has_team']
                ? $q->whereHas('teamMemberships', $inTerm)
                : $q->whereDoesntHave('teamMemberships', $inTerm))
            ->when($filters['search'] ?? null, function ($q, $search) {
                $q->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                      ->orWhere('email', 'like', "%{$search}%")
                      ->orWhere('university_number', 'like', "%{$search}%");
                });
            })
            ->orderBy('name')
            ->get();

        $withTeam = Student::whereHas('teamMemberships', $inTerm)->count();
        $total    = Student::count();

        return response()->json([
            'students' => StudentResource::collection($students),
            'summary'  => [
                'total'        => $total,
                'inactive'     => Student::where('is_active', false)->count(),
                'with_team'    => $withTeam,
                'without_team' => $total - $withTeam,
            ],
        ]);
    }

    // GET /api/admin/students/{id}
    // البيانات + فريقه + أفكاره + علامته النهائية إن اعتُمدت
    public function show(int $id, GradeCalculator $grades): JsonResponse
    {
        $student = $this->find($id);

        if (! $student) {
            return $this->notFound();
        }

        $membership = $student->teamMemberships->first();

        $ideas = Idea::where('proposed_by_student_id', $student->id)
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $final = $membership ? $grades->studentSummary($membership->team, $student->id) : null;

        return response()->json([
            'student'     => new StudentResource($student),
            'ideas'       => [
                'pending'  => (int) ($ideas['pending'] ?? 0),
                'approved' => (int) ($ideas['approved'] ?? 0),
                'rejected' => (int) ($ideas['rejected'] ?? 0),
            ],
            'final_grade' => $final ? [
                'final_score'  => $final['final_score'],
                'result_label' => $final['result_label'],
            ] : null,
        ]);
    }

    // PATCH /api/admin/students/{id}   (أي حقل عدا كلمة المرور)
    public function update(UpdateStudentRequest $request, int $id): JsonResponse
    {
        $student = $this->find($id);

        if (! $student) {
            return $this->notFound();
        }

        $data = $request->validated();

        if (empty($data)) {
            return $this->fail('لم يتم إرسال أي حقل للتعديل');
        }

        $student->update($data);

        SecurityLog::event('admin_action', ['action' => 'student_update', 'target' => $student->email, 'by' => SecurityLog::actor()]);

        return response()->json([
            'message' => 'تم تعديل بيانات «' . $student->name . '»',
            'student' => new StudentResource($this->find($id)),
        ]);
    }

    // POST /api/admin/students/{id}/activate
    public function activate(int $id): JsonResponse
    {
        $student = $this->find($id);

        if (! $student) {
            return $this->notFound();
        }

        if ($student->is_active) {
            return $this->fail('الحساب مفعّل مسبقاً');
        }

        $student->update(['is_active' => true]);

        SecurityLog::event('admin_action', ['action' => 'student_activate', 'target' => $student->email, 'by' => SecurityLog::actor()]);

        return response()->json([
            'message' => 'تم تفعيل حساب «' . $student->name . '»',
            'student' => new StudentResource($this->find($id)),
        ]);
    }

    // POST /api/admin/students/{id}/deactivate
    // يُخرجه من كل الأجهزة فوراً، ويبقى في فريقه (مع تنبيه للإدارة)
    public function deactivate(int $id): JsonResponse
    {
        $student = $this->find($id);

        if (! $student) {
            return $this->notFound();
        }

        if (! $student->is_active) {
            return $this->fail('الحساب معطّل مسبقاً');
        }

        DB::transaction(function () use ($student) {
            $student->update(['is_active' => false]);
            $student->tokens()->delete();
        });

        $membership = $student->teamMemberships->first();
        $warning    = null;

        if ($membership) {
            $warning = $membership->role === 'leader'
                ? 'تنبيه: الطالب قائد فريق «' . $membership->team->name . '»'
                : 'تنبيه: الطالب عضو في فريق «' . $membership->team->name . '»';
        }

        SecurityLog::event('admin_action', ['action' => 'student_deactivate', 'target' => $student->email, 'by' => SecurityLog::actor()]);

        return response()->json([
            'message' => 'تم تعطيل حساب «' . $student->name . '» وتسجيل خروجه من كل الأجهزة',
            'warning' => $warning,
            'student' => new StudentResource($this->find($id)),
        ]);
    }

    // =====================================================================

    // الطالب مع عضويته في الفصل الحالي
    private function find(int $id): ?Student
    {
        $termId = AcademicTerm::current()?->id;

        return Student::with(['teamMemberships' => fn ($q) => $q->where('academic_term_id', $termId)->with('team')])
            ->find($id);
    }

    private function fail(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 422);
    }

    private function notFound(): JsonResponse
    {
        return response()->json(['message' => 'الطالب غير موجود'], 404);
    }
}
