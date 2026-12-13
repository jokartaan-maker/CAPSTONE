<?php

namespace App\Http\Controllers\Api\Committee;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\ForgotPasswordRequest;
use App\Http\Requests\Student\ResetPasswordRequest;
use App\Http\Requests\Student\VerifyOtpRequest;
use App\Models\CommitteeMember;
use App\Notifications\CommitteeOtpNotification;
use App\Notifications\CommitteePasswordChangedNotification;
use App\Services\SecurityLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

// استعادة كلمة مرور عضو اللجنة بـ OTP (نفس منطق المشرف، جدول منفصل)
// الـ Requests نفسها مستخدمة من مجلد Student لأن حقولها عامة (email, otp, token, password)
class PasswordResetController extends Controller
{
    private const TABLE                   = 'committee_otp_tokens';
    private const OTP_MINUTES             = 10;   // صلاحية الرمز
    private const MAX_ATTEMPTS            = 5;    // محاولات خاطئة قبل إلغاء الرمز
    private const RESEND_COOLDOWN_SECONDS = 60;   // أقل مدة بين رمزين لنفس البريد

    // POST /api/committee/forgot-password   { email }
    public function forgot(ForgotPasswordRequest $request): JsonResponse
    {
        $email  = $request->validated('email');
        $member = CommitteeMember::where('email', $email)->first();

        // الرمز يُرسل فقط لحساب يستطيع الدخول (مفعّل)
        // معطّل / غير موجود ← لا شيء يُرسل، والرد نفسه للجميع
        if ($member && $member->canLogin()) {
            $existing = DB::table(self::TABLE)->where('email', $email)->first();

            $tooSoon = $existing
                && now()->diffInSeconds($existing->created_at, true) < self::RESEND_COOLDOWN_SECONDS;

            if (! $tooSoon) {
                $otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

                DB::table(self::TABLE)->updateOrInsert(
                    ['email' => $email],
                    [
                        'otp'         => Hash::make($otp),   // يُخزَّن كـ hash
                        'attempts'    => 0,
                        'reset_token' => null,
                        'expires_at'  => now()->addMinutes(self::OTP_MINUTES),
                        'verified_at' => null,
                        'created_at'  => now(),
                        'updated_at'  => now(),
                    ]
                );

                try {
                    $member->notify(new CommitteeOtpNotification($otp));
                } catch (\Throwable $e) {
                    // فشل الإرسال لا يغيّر الرد، حتى لا نكشف أن البريد مسجّل
                    Log::error('Committee OTP mail failed', ['email' => $email, 'error' => $e->getMessage()]);
                }
            }
        }

        return response()->json([
            'message' => 'إذا كان البريد مسجّلاً لدينا، ستصلك رسالة تحتوي رمز التحقق خلال دقائق',
        ]);
    }

    // POST /api/committee/verify-otp   { email, otp }
    public function verifyOtp(VerifyOtpRequest $request): JsonResponse
    {
        $data   = $request->validated();
        $record = DB::table(self::TABLE)->where('email', $data['email'])->first();

        $invalid = response()->json([
            'message' => 'رمز التحقق غير صحيح أو منتهي الصلاحية',
        ], 422);

        // لا يوجد رمز، أو منتهٍ، أو استُخدم، أو استُنفدت المحاولات
        if (
            ! $record
            || now()->isAfter($record->expires_at)
            || $record->verified_at !== null
            || $record->attempts >= self::MAX_ATTEMPTS
        ) {
            return $invalid;
        }

        // رمز خاطئ: نزيد عدد المحاولات
        if (! Hash::check($data['otp'], $record->otp)) {
            DB::table(self::TABLE)->where('email', $data['email'])->increment('attempts');

            return $invalid;
        }

        $resetToken = Str::random(64);

        DB::table(self::TABLE)->where('email', $data['email'])->update([
            'reset_token' => Hash::make($resetToken),
            'verified_at' => now(),
            'updated_at'  => now(),
        ]);

        return response()->json([
            'message'     => 'تم التحقق من الرمز بنجاح',
            'reset_token' => $resetToken,
            'email'       => $data['email'],
        ]);
    }

    // POST /api/committee/reset-password   { email, token, password, password_confirmation }
    public function reset(ResetPasswordRequest $request): JsonResponse
    {
        $data   = $request->validated();
        $record = DB::table(self::TABLE)
            ->where('email', $data['email'])
            ->whereNotNull('verified_at')
            ->first();

        if (
            ! $record
            || ! Hash::check($data['token'], $record->reset_token)
            || now()->isAfter(Carbon::parse($record->expires_at)->addMinutes(self::OTP_MINUTES))
        ) {
            return response()->json([
                'message' => 'جلسة إعادة التعيين غير صالحة، ابدأ من جديد',
            ], 422);
        }

        $member = CommitteeMember::where('email', $data['email'])->first();

        if (! $member || ! $member->canLogin()) {
            return response()->json(['message' => 'الحساب غير متاح'], 422);
        }

        $member->forceFill([
            'password'       => $data['password'],
            'remember_token' => Str::random(60),
        ])->save();

        // خروج من كل الأجهزة، والرمز يُحذف حتى لا يُستخدم مرة أخرى
        $member->tokens()->delete();
        DB::table(self::TABLE)->where('email', $data['email'])->delete();

        $member->notify(new CommitteePasswordChangedNotification());

        SecurityLog::event('password_reset', ['role' => 'committee', 'email' => $member->email]);

        return response()->json([
            'message' => 'تم تغيير كلمة المرور بنجاح، يمكنك تسجيل الدخول الآن',
        ]);
    }
}
