<?php

namespace App\Services;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\RateLimiter;

// قفل الحساب بعد محاولات دخول فاشلة متتالية (حماية من تخمين كلمة المرور)
// العدّاد لكل (دور + بريد)، وليس لكل IP: تغيير الـ IP لا يفيد المهاجم
class LoginGuard
{
    public const MAX_ATTEMPTS = 5;       // محاولات خاطئة
    public const LOCK_SECONDS = 900;     // 15 دقيقة

    // قبل فحص كلمة المرور: هل الحساب مقفل؟ يرجع رد 429 أو null
    public static function locked(string $role, string $email): ?JsonResponse
    {
        $key = self::key($role, $email);

        if (! RateLimiter::tooManyAttempts($key, self::MAX_ATTEMPTS)) {
            return null;
        }

        $seconds = RateLimiter::availableIn($key);
        $minutes = (int) ceil($seconds / 60);

        return response()->json([
            'message'     => "تم قفل الحساب مؤقتاً بسبب محاولات دخول خاطئة متكررة، حاول بعد {$minutes} دقيقة",
            'retry_after' => $seconds,
        ], 429, ['Retry-After' => $seconds]);
    }

    // محاولة خاطئة: زيادة العدّاد، وتسجيلها في السجل الأمني
    public static function failed(string $role, string $email): void
    {
        $key      = self::key($role, $email);
        $attempts = RateLimiter::hit($key, self::LOCK_SECONDS);

        SecurityLog::event('login_failed', ['role' => $role, 'email' => self::clean($email), 'attempt' => $attempts], 'warning');

        if ($attempts === self::MAX_ATTEMPTS) {
            SecurityLog::event('account_locked', ['role' => $role, 'email' => self::clean($email), 'minutes' => self::LOCK_SECONDS / 60], 'warning');
        }
    }

    // دخول ناجح: تصفير العدّاد
    public static function succeeded(string $role, string $email): void
    {
        RateLimiter::clear(self::key($role, $email));

        SecurityLog::event('login_success', ['role' => $role, 'email' => self::clean($email)]);
    }

    private static function key(string $role, string $email): string
    {
        return 'login-fail:' . $role . ':' . sha1(self::clean($email));
    }

    private static function clean(string $email): string
    {
        return strtolower(trim($email));
    }
}
