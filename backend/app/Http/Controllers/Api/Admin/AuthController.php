<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Supervisor\LoginRequest;
use App\Http\Resources\Admin\AdminResource;
use App\Models\Admin;
use App\Services\LoginGuard;
use App\Services\SecurityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

// دخول الإدارة (لا يوجد تسجيل: الحسابات من الـ Seeder)
// LoginRequest نفسه المستخدم للمشرف واللجنة لأن الحقول واحدة
class AuthController extends Controller
{
    // POST /api/admin/login   { email, password, remember? }
    public function login(LoginRequest $request): JsonResponse
    {
        $data  = $request->validated();

        // الحساب مقفل مؤقتاً بعد محاولات خاطئة متكررة
        if ($locked = LoginGuard::locked('admin', $data['email'])) {
            return $locked;
        }
        $admin = Admin::where('email', strtolower(trim($data['email'])))->first();

        // نفس الرسالة للبريد الخطأ وكلمة المرور الخطأ
        if (! $admin || ! Hash::check($data['password'], $admin->password)) {
            LoginGuard::failed('admin', $data['email']);

            return response()->json([
                'message' => 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
            ], 401);
        }

        if (! $admin->canLogin()) {
            SecurityLog::event('login_blocked', ['role' => 'admin', 'email' => $admin->email], 'warning');

            return response()->json([
                'message'   => 'هذا الحساب معطّل',
                'is_active' => false,
            ], 403);
        }

        LoginGuard::succeeded('admin', $data['email']);

        $remember  = $request->boolean('remember');
        $expiresAt = $remember ? now()->addDays(30) : now()->addDay();
        $token     = $admin->createToken('admin-login', ['admin'], $expiresAt);

        return response()->json([
            'message'    => 'تم تسجيل الدخول بنجاح',
            'token'      => $token->plainTextToken,
            'expires_at' => $expiresAt->toIso8601String(),
            'admin'      => new AdminResource($admin),
        ]);
    }

    // GET /api/admin/me
    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'admin' => new AdminResource($request->user()),
        ]);
    }

    // POST /api/admin/logout
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'تم تسجيل الخروج بنجاح',
        ]);
    }
}
