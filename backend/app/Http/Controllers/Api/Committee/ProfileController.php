<?php

namespace App\Http\Controllers\Api\Committee;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\ChangePasswordRequest;
use App\Http\Resources\Committee\CommitteeMemberResource;
use App\Notifications\CommitteePasswordChangedNotification;
use App\Services\SecurityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

// الملف الشخصي لعضو اللجنة: عرض فقط (التعديل من صلاحية الإدارة) + تغيير كلمة المرور
class ProfileController extends Controller
{
    // GET /api/committee/profile
    public function show(Request $request): JsonResponse
    {
        $member = $request->user();

        return response()->json([
            'member'       => new CommitteeMemberResource($member),
            // ما يستطيع فعله حسب دوره (تستخدمه الواجهة لإظهار/إخفاء الأزرار)
            'permissions'  => [
                'review_ideas'           => true,
                'evaluate_presentations' => true,
                'manage_deadlines'       => true,
                'finalize_grades'        => $member->isChair(),
            ],
            'member_since' => $member->created_at?->toDateString(),
            'note'         => 'لتعديل بياناتك يرجى التواصل مع الإدارة',
        ]);
    }

    // PUT /api/committee/profile/password   { current_password, password, password_confirmation }
    public function changePassword(ChangePasswordRequest $request): JsonResponse
    {
        $member = $request->user();
        $data   = $request->validated();

        // 1) التحقق من كلمة المرور الحالية
        if (! Hash::check($data['current_password'], $member->password)) {
            return response()->json([
                'message' => 'كلمة المرور الحالية غير صحيحة',
                'errors'  => ['current_password' => ['كلمة المرور الحالية غير صحيحة']],
            ], 422);
        }

        // 2) حفظ كلمة المرور الجديدة (تُشفَّر تلقائياً)
        $member->update(['password' => $data['password']]);

        // 3) خروج من كل الأجهزة الأخرى، ويبقى هذا الجهاز داخلاً
        $member->tokens()->where('id', '!=', $member->currentAccessToken()->id)->delete();

        // 4) إيميل التنبيه الأمني
        $member->notify(new CommitteePasswordChangedNotification(keptCurrentDevice: true));

        SecurityLog::event('password_changed', ['role' => 'committee', 'email' => $request->user()->email]);

        return response()->json([
            'message' => 'تم تغيير كلمة المرور بنجاح، وتم تسجيل الخروج من الأجهزة الأخرى',
        ]);
    }
}
