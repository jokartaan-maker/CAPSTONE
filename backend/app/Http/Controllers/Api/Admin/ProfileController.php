<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\ChangePasswordRequest;
use App\Http\Resources\Admin\AdminResource;
use App\Notifications\AdminPasswordChangedNotification;
use App\Services\SecurityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

// الملف الشخصي للمدير: عرض + تغيير كلمة المرور
class ProfileController extends Controller
{
    // GET /api/admin/profile
    public function show(Request $request): JsonResponse
    {
        return response()->json([
            'admin'        => new AdminResource($request->user()),
            'member_since' => $request->user()->created_at?->toDateString(),
        ]);
    }

    // PUT /api/admin/profile/password   { current_password, password, password_confirmation }
    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $admin = $request->user();
        $data  = $request->validated();

        if (! Hash::check($data['current_password'], $admin->password)) {
            return response()->json([
                'message' => 'كلمة المرور الحالية غير صحيحة',
                'errors'  => ['current_password' => ['كلمة المرور الحالية غير صحيحة']],
            ], 422);
        }

        $admin->update(['password' => $data['password']]);

        // خروج من كل الأجهزة الأخرى، ويبقى هذا الجهاز داخلاً
        $admin->tokens()->where('id', '!=', $admin->currentAccessToken()->id)->delete();

        $admin->notify(new AdminPasswordChangedNotification(keptCurrentDevice: true));

        SecurityLog::event('password_changed', ['role' => 'admin', 'email' => $request->user()->email]);

        return response()->json([
            'message' => 'تم تغيير كلمة المرور بنجاح، وتم تسجيل الخروج من الأجهزة الأخرى',
        ]);
    }
}
