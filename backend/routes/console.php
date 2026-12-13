<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// حذف التوكنات المنتهية منذ أكثر من 24 ساعة، كل يوم الساعة 3 فجراً
// للتشغيل: php artisan schedule:work  (أو cron على الخادم: * * * * * php artisan schedule:run)
Schedule::command('sanctum:prune-expired --hours=24')->dailyAt('03:00');
