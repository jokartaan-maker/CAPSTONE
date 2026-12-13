<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;

// سجل أمني منفصل: storage/logs/security-YYYY-MM-DD.log
// يسجّل من؟ ماذا؟ متى؟ ومن أي IP؟  ولا يسجّل كلمات المرور أو التوكنات أبداً
class SecurityLog
{
    public static function event(string $event, array $context = [], string $level = 'info'): void
    {
        try {
            $request = request();

            Log::channel('security')->log($level, $event, $context + [
                'ip'         => $request?->ip(),
                'user_agent' => substr((string) $request?->userAgent(), 0, 150),
            ]);
        } catch (\Throwable) {
            // فشل التسجيل لا يُفشل العملية الأصلية
        }
    }

    // من قام بالإجراء (المستخدم صاحب التوكن الحالي)
    public static function actor(): ?string
    {
        $user = request()?->user();

        return $user ? class_basename($user) . '#' . $user->id . ' ' . ($user->email ?? '') : null;
    }
}
