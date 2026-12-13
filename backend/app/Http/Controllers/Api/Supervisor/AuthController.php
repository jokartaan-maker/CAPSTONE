<?php

namespace App\Http\Controllers\Api\Supervisor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Supervisor\LoginRequest;
use App\Http\Requests\Supervisor\RegisterRequest;
use App\Http\Resources\Supervisor\SupervisorResource;
use App\Models\Supervisor;
use App\Services\Notifier;
use App\Services\LoginGuard;
use App\Services\SecurityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    // GET /api/supervisor/register-options
    // محتوى قوائم شاشة التسجيل
    public function registerOptions(): JsonResponse
    {
        return response()->json([
            'academic_titles'        => collect(config('staff.academic_titles'))
                ->map(fn ($label, $value) => ['value' => $value, 'label' => $label])
                ->values(),
            'departments'            => config('staff.departments'),
            'min_teams'              => config('staff.min_teams'),
            'max_teams'              => config('staff.max_teams'),
            'max_research_interests' => config('staff.max_research_interests'),
        ]);
    }

    // POST /api/supervisor/register
    // التسجيل لا يعطي توكن: الحساب ينتظر موافقة الإدارة أولاً
    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->validated();

        $supervisor = Supervisor::create([
            'name'                => $data['name'],
            'email'               => $data['email'],
            'employee_number'     => $data['employee_number'],
            'phone'               => $data['phone'] ?? null,
            'password'            => $data['password'],            // يُشفَّر تلقائياً (cast: hashed)
            'academic_title'      => $data['academic_title'],
            'department'          => $data['department'],
            'specialization'      => $data['specialization'],
            'research_interests'  => $data['research_interests'] ?? [],
            'max_teams'           => $data['max_teams'],
            'registration_status' => 'pending',
            'is_active'           => true,
        ]);

        // إشعار للإدارة: طلب تسجيل مشرف ينتظر القرار
        Notifier::toAdmins('system', 'طلب تسجيل مشرف جديد: ' . $supervisor->name,
            $supervisor->department . ' — ' . $supervisor->employee_number, '/admin/supervisors/' . $supervisor->id, 'important');

        return response()->json([
            'message'    => 'تم إرسال طلب التسجيل بنجاح، وحسابك الآن بانتظار موافقة الإدارة',
            'supervisor' => new SupervisorResource($supervisor),
        ], 201);
    }

    // POST /api/supervisor/login
    public function login(LoginRequest $request): JsonResponse
    {
        $data       = $request->validated();

        // الحساب مقفل مؤقتاً بعد محاولات خاطئة متكررة
        if ($locked = LoginGuard::locked('supervisor', $data['email'])) {
            return $locked;
        }
        $supervisor = Supervisor::where('email', strtolower(trim($data['email'])))->first();

        // نفس الرسالة للبريد الخطأ وكلمة المرور الخطأ (لا نكشف أي البريدات مسجّلة)
        if (! $supervisor || ! Hash::check($data['password'], $supervisor->password)) {
            LoginGuard::failed('supervisor', $data['email']);

            return response()->json([
                'message' => 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
            ], 401);
        }

        // كلمة المرور صحيحة لكن الحساب لا يستطيع الدخول: نوضح السبب
        if (! $supervisor->canLogin()) {
            SecurityLog::event('login_blocked', ['role' => 'supervisor', 'email' => $supervisor->email], 'warning');

            return response()->json([
                'message'             => $this->blockedMessage($supervisor),
                'registration_status' => $supervisor->registration_status,
                'rejection_reason'    => $supervisor->rejection_reason,   // سبب رفض الإدارة (إن وُجد)
                'is_active'           => $supervisor->is_active,
            ], 403);
        }

        LoginGuard::succeeded('supervisor', $data['email']);

        $remember  = $request->boolean('remember');
        $expiresAt = $remember ? now()->addDays(30) : now()->addDay();
        $token     = $supervisor->createToken('supervisor-login', ['supervisor'], $expiresAt);

        return response()->json([
            'message'    => 'تم تسجيل الدخول بنجاح',
            'token'      => $token->plainTextToken,
            'expires_at' => $expiresAt->toIso8601String(),
            'supervisor' => new SupervisorResource($supervisor),
        ]);
    }

    // GET /api/supervisor/me
    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'supervisor' => new SupervisorResource($request->user()),
        ]);
    }

    // POST /api/supervisor/logout
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'تم تسجيل الخروج بنجاح',
        ]);
    }

    // ---------- دوال مساعدة ----------

    // سبب منع الدخول حسب حالة الحساب
    private function blockedMessage(Supervisor $supervisor): string
    {
        return match (true) {
            $supervisor->registration_status === 'pending'  => 'حسابك بانتظار موافقة الإدارة، ستتمكن من الدخول بعد قبول طلب التسجيل',
            $supervisor->registration_status === 'rejected' => 'تم رفض طلب التسجيل'
                . ($supervisor->rejection_reason ? ': ' . $supervisor->rejection_reason : '، يرجى التواصل مع الإدارة'),
            default                                         => 'الحساب معطّل، يرجى مراجعة الإدارة',
        };
    }
}
