<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CommitteeIndexRequest;
use App\Http\Requests\Admin\StoreCommitteeMemberRequest;
use App\Http\Requests\Admin\UpdateCommitteeMemberRequest;
use App\Http\Resources\Admin\CommitteeMemberResource;
use App\Models\CommitteeMember;
use App\Notifications\CommitteeWelcomeNotification;
use App\Services\SecurityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

// إدارة أعضاء اللجنة: إنشاء، تعديل، رئيس واحد فقط، التفعيل والتعطيل (لا يوجد حذف)
class CommitteeMemberController extends Controller
{
    private const COUNTS = ['ideaVotes', 'presentationEvaluations'];

    // GET /api/admin/committee?role=&is_active=&search=
    public function index(CommitteeIndexRequest $request): JsonResponse
    {
        $filters = $request->validated();

        $members = CommitteeMember::withCount(self::COUNTS)
            ->when($filters['role'] ?? null, fn ($q, $r) => $q->where('role', $r))
            ->when(isset($filters['is_active']), fn ($q) => $q->where('is_active', (bool) $filters['is_active']))
            ->when($filters['search'] ?? null, function ($q, $search) {
                $q->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                      ->orWhere('email', 'like', "%{$search}%")
                      ->orWhere('employee_number', 'like', "%{$search}%");
                });
            })
            ->orderByRaw("role = 'chair' desc")   // الرئيس أولاً
            ->orderBy('name')
            ->get();

        return response()->json([
            'members' => CommitteeMemberResource::collection($members),
            'summary' => [
                'total'    => CommitteeMember::count(),
                'active'   => CommitteeMember::where('is_active', true)->count(),
                'inactive' => CommitteeMember::where('is_active', false)->count(),
                'chair'    => CommitteeMember::where('role', 'chair')->value('name'),
            ],
        ]);
    }

    // GET /api/admin/committee/{id}
    public function show(int $id): JsonResponse
    {
        $member = $this->find($id);

        return $member
            ? response()->json(['member' => new CommitteeMemberResource($member)])
            : $this->notFound();
    }

    // POST /api/admin/committee   { name, email, employee_number?, phone?, academic_title, department, role? }
    // كلمة مرور عشوائية لا يعرفها أحد، والعضو يعيّن كلمته من "نسيت كلمة المرور"
    public function store(StoreCommitteeMemberRequest $request): JsonResponse
    {
        $data = $request->validated();
        $role = $data['role'] ?? 'member';

        $member = DB::transaction(function () use ($data, $role) {
            // رئيس واحد فقط: الرئيس الحالي يصبح عضواً
            if ($role === 'chair') {
                CommitteeMember::where('role', 'chair')->update(['role' => 'member']);
            }

            return CommitteeMember::create($data + [
                'role'      => $role,
                'password'  => Str::random(40),
                'is_active' => true,
            ]);
        });

        try {
            $member->notify(new CommitteeWelcomeNotification());
        } catch (\Throwable $e) {
            Log::error('Committee welcome mail failed', ['id' => $member->id, 'error' => $e->getMessage()]);
        }

        SecurityLog::event('admin_action', ['action' => 'committee_store', 'target' => $member->email, 'by' => SecurityLog::actor()]);

        return response()->json([
            'message' => 'تم إنشاء حساب «' . $member->name . '» (' . $member->roleLabel() . ')، وأُرسل له إيميل لتعيين كلمة المرور',
            'member'  => new CommitteeMemberResource($this->find($member->id)),
        ], 201);
    }

    // PATCH /api/admin/committee/{id}   (أي حقل، ومنها role)
    public function update(UpdateCommitteeMemberRequest $request, int $id): JsonResponse
    {
        $member = $this->find($id);

        if (! $member) {
            return $this->notFound();
        }

        $data = $request->validated();

        if (empty($data)) {
            return $this->fail('لم يتم إرسال أي حقل للتعديل');
        }

        $newRole = $data['role'] ?? $member->role;

        // لا تبقى اللجنة بلا رئيس: الرئيس لا يُحوَّل لعضو مباشرة
        if ($member->isChair() && $newRole === 'member') {
            return $this->fail('لا يمكن تحويل الرئيس إلى عضو مباشرة، عيّن رئيساً آخر وسيصبح هو عضواً تلقائياً');
        }

        // الرئيس الجديد يجب أن يكون مفعّلاً
        if ($newRole === 'chair' && ! $member->isChair() && ! $member->is_active) {
            return $this->fail('لا يمكن تعيين عضو معطّل رئيساً للجنة، فعّله أولاً');
        }

        $previousChair = null;

        DB::transaction(function () use ($member, $data, $newRole, &$previousChair) {
            if ($newRole === 'chair' && ! $member->isChair()) {
                $previousChair = CommitteeMember::where('role', 'chair')->value('name');
                CommitteeMember::where('role', 'chair')->update(['role' => 'member']);
            }

            $member->update($data);
        });

        SecurityLog::event('admin_action', ['action' => 'committee_update', 'target' => $member->email, 'by' => SecurityLog::actor()]);

        return response()->json([
            'message' => 'تم تعديل بيانات «' . $member->name . '»'
                . ($previousChair ? '، وأصبح رئيس اللجنة بدلاً من «' . $previousChair . '»' : ''),
            'member'  => new CommitteeMemberResource($this->find($id)),
        ]);
    }

    // POST /api/admin/committee/{id}/activate
    public function activate(int $id): JsonResponse
    {
        $member = $this->find($id);

        if (! $member) {
            return $this->notFound();
        }

        if ($member->is_active) {
            return $this->fail('الحساب مفعّل مسبقاً');
        }

        $member->update(['is_active' => true]);

        SecurityLog::event('admin_action', ['action' => 'committee_activate', 'target' => $member->email, 'by' => SecurityLog::actor()]);

        return response()->json([
            'message' => 'تم تفعيل حساب «' . $member->name . '»',
            'member'  => new CommitteeMemberResource($this->find($id)),
        ]);
    }

    // POST /api/admin/committee/{id}/deactivate
    public function deactivate(int $id): JsonResponse
    {
        $member = $this->find($id);

        if (! $member) {
            return $this->notFound();
        }

        if (! $member->is_active) {
            return $this->fail('الحساب معطّل مسبقاً');
        }

        // الرئيس يعتمد العلامات: لا يُعطَّل قبل تعيين رئيس آخر
        if ($member->isChair()) {
            return $this->fail('لا يمكن تعطيل رئيس اللجنة، عيّن رئيساً آخر أولاً');
        }

        DB::transaction(function () use ($member) {
            $member->update(['is_active' => false]);
            $member->tokens()->delete();
        });

        SecurityLog::event('admin_action', ['action' => 'committee_deactivate', 'target' => $member->email, 'by' => SecurityLog::actor()]);

        return response()->json([
            'message' => 'تم تعطيل حساب «' . $member->name . '» وتسجيل خروجه من كل الأجهزة',
            'member'  => new CommitteeMemberResource($this->find($id)),
        ]);
    }

    // =====================================================================

    private function find(int $id): ?CommitteeMember
    {
        return CommitteeMember::withCount(self::COUNTS)->find($id);
    }

    private function fail(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 422);
    }

    private function notFound(): JsonResponse
    {
        return response()->json(['message' => 'عضو اللجنة غير موجود'], 404);
    }
}
