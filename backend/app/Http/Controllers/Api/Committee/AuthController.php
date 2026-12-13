<?php

namespace App\Http\Controllers\Api\Committee;

use App\Http\Controllers\Controller;
use App\Http\Requests\Supervisor\LoginRequest;
use App\Http\Resources\Committee\CommitteeMemberResource;
use App\Models\CommitteeMember;
use App\Services\LoginGuard;
use App\Services\SecurityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

// دخول أعضاء اللجنة (لا يوجد تسجيل: الإدارة تنشئ الحسابات)
// LoginRequest نفسه المستخدم للمشرف لأن الحقول واحدة (email, password, remember)
class AuthController extends Controller
{
    // POST /api/committee/login   { email, password, remember? }
    public function login(LoginRequest $request): JsonResponse
    {
        $data   = $request->validated();

        // الحساب مقفل مؤقتاً بعد محاولات خاطئة متكررة
        if ($locked = LoginGuard::locked('committee', $data['email'])) {
            return $locked;
        }
        $member = CommitteeMember::where('email', strtolower(trim($data['email'])))->first();

        // نفس الرسالة للبريد الخطأ وكلمة المرور الخطأ (لا نكشف أي البريدات مسجّلة)
        if (! $member || ! Hash::check($data['password'], $member->password)) {
            LoginGuard::failed('committee', $data['email']);

            return response()->json([
                'message' => 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
            ], 401);
        }

        // كلمة المرور صحيحة لكن الحساب معطّل: نوضح السبب
        if (! $member->canLogin()) {
            SecurityLog::event('login_blocked', ['role' => 'committee', 'email' => $member->email], 'warning');

            return response()->json([
                'message'   => 'حسابك معطّل، يرجى مراجعة الإدارة',
                'is_active' => false,
            ], 403);
        }

        LoginGuard::succeeded('committee', $data['email']);

        $remember  = $request->boolean('remember');
        $expiresAt = $remember ? now()->addDays(30) : now()->addDay();
        $token     = $member->createToken('committee-login', ['committee'], $expiresAt);

        return response()->json([
            'message'    => 'تم تسجيل الدخول بنجاح',
            'token'      => $token->plainTextToken,
            'expires_at' => $expiresAt->toIso8601String(),
            'member'     => new CommitteeMemberResource($member),
        ]);
    }

    // GET /api/committee/me
    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'member' => new CommitteeMemberResource($request->user()),
        ]);
    }

    // POST /api/committee/logout
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'تم تسجيل الخروج بنجاح',
        ]);
    }
}
