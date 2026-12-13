<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RejectSupervisorRequest;
use App\Http\Requests\Admin\SupervisorIndexRequest;
use App\Http\Requests\Admin\UpdateSupervisorRequest;
use App\Http\Resources\Admin\SupervisorResource;
use App\Models\AcademicTerm;
use App\Models\Idea;
use App\Models\Supervisor;
use App\Models\Team;
use App\Notifications\SupervisorRegistrationApprovedNotification;
use App\Notifications\SupervisorRegistrationRejectedNotification;
use App\Services\SecurityLog;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

// إدارة المشرفين: قرار التسجيل، تعديل البيانات، التفعيل والتعطيل (لا يوجد حذف)
class SupervisorController extends Controller
{
    // GET /api/admin/supervisors?registration_status=&is_active=&department=&search=
    public function index(SupervisorIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();

        $supervisors = $this->withCurrentTeams(Supervisor::query())
            ->when($filters['registration_status'] ?? null, fn ($q, $s) => $q->where('registration_status', $s))
            ->when(isset($filters['is_active']), fn ($q) => $q->where('is_active', (bool) $filters['is_active']))
            ->when($filters['department'] ?? null, fn ($q, $d) => $q->where('department', $d))
            ->when($filters['search'] ?? null, function ($q, $search) {
                $q->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                      ->orWhere('email', 'like', "%{$search}%")
                      ->orWhere('employee_number', 'like', "%{$search}%");
                });
            })
            // طلبات التسجيل المعلّقة أولاً، ثم الأحدث
            ->orderByRaw("case registration_status when 'pending' then 1 else 2 end")
            ->latest('id')
            ->get();

        $counts = Supervisor::selectRaw('registration_status, count(*) as total')
            ->groupBy('registration_status')
            ->pluck('total', 'registration_status');

        return response()->json([
            'supervisors' => SupervisorResource::collection($supervisors),
            'summary'     => [
                'pending'  => (int) ($counts['pending'] ?? 0),
                'approved' => (int) ($counts['approved'] ?? 0),
                'rejected' => (int) ($counts['rejected'] ?? 0),
                'inactive' => Supervisor::where('is_active', false)->count(),
            ],
        ]);
    }

    // GET /api/admin/supervisors/{id}
    public function show(int $id): JsonResponse
    {
        $supervisor = $this->find($id);

        if (! $supervisor) {
            return $this->notFound();
        }

        $term = AcademicTerm::current();

        $teams = $term
            ? Team::where('supervisor_id', $supervisor->id)
                ->where('academic_term_id', $term->id)
                ->withCount(['members', 'externalMembers'])
                ->orderBy('name')
                ->get()
                ->map(fn (Team $team) => [
                    'id'           => $team->id,
                    'name'         => $team->name,
                    'status'       => $team->status,
                    'status_label' => $team->statusLabel(),
                    'members'      => $team->occupiedSeats(),
                ])
            : collect();

        $ideas = Idea::where('supervisor_id', $supervisor->id)
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        return response()->json([
            'supervisor' => new SupervisorResource($supervisor),
            'teams'      => $teams->values(),
            'ideas'      => [
                'pending'  => (int) ($ideas['pending'] ?? 0),
                'approved' => (int) ($ideas['approved'] ?? 0),
                'rejected' => (int) ($ideas['rejected'] ?? 0),
            ],
        ]);
    }

    // POST /api/admin/supervisors/{id}/approve
    public function approve(int $id): JsonResponse
    {
        $supervisor = $this->find($id);

        if (! $supervisor) {
            return $this->notFound();
        }

        if ($supervisor->registration_status === 'approved') {
            return $this->fail('طلب تسجيل هذا المشرف مقبول مسبقاً');
        }

        $supervisor->update([
            'registration_status' => 'approved',
            'rejection_reason'    => null,
            'reviewed_at'         => now(),
        ]);

        $this->notify($supervisor, new SupervisorRegistrationApprovedNotification());

        SecurityLog::event('admin_action', ['action' => 'supervisor_approve', 'target' => $supervisor->email, 'by' => SecurityLog::actor()]);

        return response()->json([
            'message'    => 'تم قبول طلب تسجيل «' . $supervisor->name . '»، وأُرسل له إيميل بذلك',
            'supervisor' => new SupervisorResource($this->find($id)),
        ]);
    }

    // POST /api/admin/supervisors/{id}/reject   { reason }
    // المرفوض يمكن قبوله لاحقاً، والمقبول يمكن رفضه إن لم تكن له فرق
    public function reject(RejectSupervisorRequest $request, int $id): JsonResponse
    {
        $supervisor = $this->find($id);

        if (! $supervisor) {
            return $this->notFound();
        }

        if ($supervisor->registration_status === 'rejected') {
            return $this->fail('طلب تسجيل هذا المشرف مرفوض مسبقاً');
        }

        if ($supervisor->current_teams_count > 0) {
            return $this->fail('لا يمكن رفض مشرف لديه ' . $supervisor->current_teams_count . ' فريق في الفصل الحالي، يمكنك تعطيله بدلاً من ذلك');
        }

        $reason = $request->validated('reason');

        DB::transaction(function () use ($supervisor, $reason) {
            $supervisor->update([
                'registration_status' => 'rejected',
                'rejection_reason'    => $reason,
                'reviewed_at'         => now(),
            ]);

            // إن كان مقبولاً وداخلاً: خروج من كل الأجهزة
            $supervisor->tokens()->delete();
        });

        $this->notify($supervisor, new SupervisorRegistrationRejectedNotification($reason));

        SecurityLog::event('admin_action', ['action' => 'supervisor_reject', 'target' => $supervisor->email, 'by' => SecurityLog::actor()]);

        return response()->json([
            'message'    => 'تم رفض طلب تسجيل «' . $supervisor->name . '»، وأُرسل له إيميل بالسبب',
            'supervisor' => new SupervisorResource($this->find($id)),
        ]);
    }

    // PATCH /api/admin/supervisors/{id}   (أي حقل من حقول التسجيل عدا كلمة المرور)
    public function update(UpdateSupervisorRequest $request, int $id): JsonResponse
    {
        $supervisor = $this->find($id);

        if (! $supervisor) {
            return $this->notFound();
        }

        $data = $request->validated();

        if (empty($data)) {
            return $this->fail('لم يتم إرسال أي حقل للتعديل');
        }

        // الحد الأقصى للفرق لا ينزل تحت عدد فرقه الحالية
        if (isset($data['max_teams']) && $data['max_teams'] < $supervisor->current_teams_count) {
            return response()->json([
                'message' => 'لدى المشرف ' . $supervisor->current_teams_count . ' فريق في الفصل الحالي، لا يمكن أن يكون الحد الأقصى أقل من ذلك',
                'errors'  => ['max_teams' => ['يجب أن يكون ' . $supervisor->current_teams_count . ' على الأقل']],
            ], 422);
        }

        $supervisor->update($data);

        SecurityLog::event('admin_action', ['action' => 'supervisor_update', 'target' => $supervisor->email, 'by' => SecurityLog::actor()]);

        return response()->json([
            'message'    => 'تم تعديل بيانات «' . $supervisor->name . '»',
            'supervisor' => new SupervisorResource($this->find($id)),
        ]);
    }

    // POST /api/admin/supervisors/{id}/activate
    public function activate(int $id): JsonResponse
    {
        $supervisor = $this->find($id);

        if (! $supervisor) {
            return $this->notFound();
        }

        if ($supervisor->is_active) {
            return $this->fail('الحساب مفعّل مسبقاً');
        }

        $supervisor->update(['is_active' => true]);

        SecurityLog::event('admin_action', ['action' => 'supervisor_activate', 'target' => $supervisor->email, 'by' => SecurityLog::actor()]);

        return response()->json([
            'message'    => 'تم تفعيل حساب «' . $supervisor->name . '»',
            'supervisor' => new SupervisorResource($this->find($id)),
        ]);
    }

    // POST /api/admin/supervisors/{id}/deactivate
    // التعطيل يُخرجه من كل الأجهزة فوراً، وفرقه تبقى كما هي
    public function deactivate(int $id): JsonResponse
    {
        $supervisor = $this->find($id);

        if (! $supervisor) {
            return $this->notFound();
        }

        if (! $supervisor->is_active) {
            return $this->fail('الحساب معطّل مسبقاً');
        }

        DB::transaction(function () use ($supervisor) {
            $supervisor->update(['is_active' => false]);
            $supervisor->tokens()->delete();
        });

        $teams = $supervisor->current_teams_count;

        SecurityLog::event('admin_action', ['action' => 'supervisor_deactivate', 'target' => $supervisor->email, 'by' => SecurityLog::actor()]);

        return response()->json([
            'message'    => 'تم تعطيل حساب «' . $supervisor->name . '» وتسجيل خروجه من كل الأجهزة',
            'warning'    => $teams > 0 ? "تنبيه: لدى المشرف {$teams} فريق في الفصل الحالي" : null,
            'supervisor' => new SupervisorResource($this->find($id)),
        ]);
    }

    // =====================================================================

    // عدد فرق المشرف في الفصل الحالي كحقل current_teams_count
    private function withCurrentTeams(Builder $query): Builder
    {
        $termId = AcademicTerm::current()?->id;

        return $query->withCount(['teams as current_teams_count' => fn ($q) => $q->where('academic_term_id', $termId)]);
    }

    private function find(int $id): ?Supervisor
    {
        return $this->withCurrentTeams(Supervisor::query())->find($id);
    }

    // فشل الإيميل لا يُفشل القرار نفسه
    private function notify(Supervisor $supervisor, $notification): void
    {
        try {
            $supervisor->notify($notification);
        } catch (\Throwable $e) {
            Log::error('Supervisor registration mail failed', ['id' => $supervisor->id, 'error' => $e->getMessage()]);
        }
    }

    private function fail(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 422);
    }

    private function notFound(): JsonResponse
    {
        return response()->json(['message' => 'المشرف غير موجود'], 404);
    }
}
