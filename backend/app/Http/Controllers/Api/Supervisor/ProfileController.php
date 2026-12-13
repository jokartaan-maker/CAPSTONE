<?php

namespace App\Http\Controllers\Api\Supervisor;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\ChangePasswordRequest;
use App\Http\Resources\Supervisor\SupervisorResource;
use App\Models\AcademicTerm;
use App\Notifications\SupervisorPasswordChangedNotification;
use App\Services\SecurityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

// الملف الشخصي للمشرف: عرض فقط (التعديل من صلاحية الإدارة) + تغيير كلمة المرور
class ProfileController extends Controller
{
    // GET /api/supervisor/profile
    public function show(Request $request): JsonResponse
    {
        $supervisor = $request->user();
        $term       = AcademicTerm::current();
        $teamsCount = $term ? $supervisor->teamsCountInTerm($term->id) : 0;

        return response()->json([
            'supervisor'   => new SupervisorResource($supervisor),
            'workload'     => [
                'current_teams' => $teamsCount,                                  // فرقه في الفصل الحالي
                'max_teams'     => $supervisor->max_teams,
                'free_slots'    => max(0, $supervisor->max_teams - $teamsCount),
            ],
            'member_since' => $supervisor->created_at?->toDateString(),
            'note'         => 'لتعديل بياناتك يرجى التواصل مع الإدارة',
        ]);
    }

    // PUT /api/supervisor/profile/password   { current_password, password, password_confirmation }
    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $supervisor = $request->user();
        $data       = $request->validated();

        // 1) التحقق من كلمة المرور الحالية
        if (! Hash::check($data['current_password'], $supervisor->password)) {
            return response()->json([
                'message' => 'كلمة المرور الحالية غير صحيحة',
                'errors'  => ['current_password' => ['كلمة المرور الحالية غير صحيحة']],
            ], 422);
        }

        // 2) حفظ كلمة المرور الجديدة (تُشفَّر تلقائياً)
        $supervisor->update(['password' => $data['password']]);

        // 3) خروج من كل الأجهزة الأخرى، ويبقى هذا الجهاز داخلاً
        $supervisor->tokens()->where('id', '!=', $supervisor->currentAccessToken()->id)->delete();

        // 4) إيميل التنبيه الأمني
        $supervisor->notify(new SupervisorPasswordChangedNotification(keptCurrentDevice: true));

        SecurityLog::event('password_changed', ['role' => 'supervisor', 'email' => $request->user()->email]);

        return response()->json([
            'message' => 'تم تغيير كلمة المرور بنجاح، وتم تسجيل الخروج من الأجهزة الأخرى',
        ]);
    }
}
