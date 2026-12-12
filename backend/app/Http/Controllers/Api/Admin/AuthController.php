<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Supervisor\LoginRequest;
use App\Http\Resources\Admin\AdminResource;
use App\Models\Admin;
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
        $admin = Admin::where('email', strtolower(trim($data['email'])))->first();

        // نفس الرسالة للبريد الخطأ وكلمة المرور الخطأ
        if (! $admin || ! Hash::check($data['password'], $admin->password)) {
            return response()->json([
                'message' => 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
            ], 401);
        }

        if (! $admin->canLogin()) {
            return response()->json([
                'message'   => 'هذا الحساب معطّل',
                'is_active' => false,
            ], 403);
        }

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
