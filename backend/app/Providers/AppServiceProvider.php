<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // حد عام: 120 طلباً في الدقيقة لكل مستخدم (حسب حسابه)، أو لكل IP لغير المسجّلين
        // يعمل مع الحدود الخاصة الأقوى على الدخول والتسجيل (throttle:5,1 ...)
        RateLimiter::for('api', function (Request $request) {
            $user = $request->user('sanctum');

            return Limit::perMinute(120)->by(
                $user ? class_basename($user) . ':' . $user->id : 'ip:' . $request->ip()
            );
        });

        // روابط الدخول والتسجيل واستعادة كلمة المرور (كل الأدوار):
        // - 5 طلبات في الدقيقة لكل بريد (10 للدخول): طلاب شبكة الجامعة (IP واحد) لا يحجب بعضهم بعضاً
        // - 60 طلباً في الدقيقة لكل IP: مهاجم يجرّب بريدات كثيرة من جهاز واحد يتوقف
        // كل رابط له عدّاده (path)، والقفل بعد 5 محاولات دخول خاطئة يبقى في LoginGuard
        RateLimiter::for('auth', function (Request $request) {
            $path  = $request->path();
            $email = strtolower(trim((string) $request->input('email')));

            // الدخول 10 لكل بريد: أعلى من قفل الحساب (5 محاولات خاطئة) حتى تظهر رسالة القفل الواضحة
            $perEmail = str_ends_with($path, '/login') ? 10 : 5;

            return [
                Limit::perMinute($perEmail)->by('auth-email:' . $path . ':' . ($email !== '' ? sha1($email) : 'ip:' . $request->ip())),
                Limit::perMinute(60)->by('auth-ip:' . $path . ':' . $request->ip()),
            ];
        });
    }
}
