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
    }
}
