<?php

namespace App\Services;

use App\Models\Admin;
use App\Models\CommitteeMember;
use App\Models\Team;
use App\Models\TeamMember;
use App\Notifications\AppNotification;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;

// إرسال الإشعارات من مكان واحد: كل Controller يستدعي سطراً واحداً
// فشل الإشعار لا يُفشل العملية الأصلية (يُسجَّل في الـ log فقط)
class Notifier
{
    // لشخص واحد (طالب / مشرف / عضو لجنة / مدير)
    public static function to(?object $user, string $type, string $title, ?string $body = null, ?string $url = null, string $level = 'normal'): void
    {
        if (! $user) {
            return;
        }

        self::send([$user], new AppNotification($type, $title, $body, $url, $level));
    }

    // لكل أعضاء الفريق، مع استثناء من قام بالفعل (إن كان منهم)
    public static function toTeam(Team $team, string $type, string $title, ?string $body = null, ?string $url = null, string $level = 'normal', ?int $exceptStudentId = null): void
    {
        $students = TeamMember::with('student')
            ->where('team_id', $team->id)
            ->when($exceptStudentId, fn ($q) => $q->where('student_id', '!=', $exceptStudentId))
            ->get()
            ->pluck('student')
            ->filter();

        self::send($students, new AppNotification($type, $title, $body, $url, $level));
    }

    // لقائد الفريق فقط
    public static function toLeader(Team $team, string $type, string $title, ?string $body = null, ?string $url = null, string $level = 'normal'): void
    {
        $leader = TeamMember::with('student')->where('team_id', $team->id)->where('role', 'leader')->first()?->student;

        self::to($leader, $type, $title, $body, $url, $level);
    }

    // لكل أعضاء اللجنة المفعّلين
    public static function toCommittee(string $type, string $title, ?string $body = null, ?string $url = null, string $level = 'normal'): void
    {
        self::send(CommitteeMember::where('is_active', true)->get(), new AppNotification($type, $title, $body, $url, $level));
    }

    // لكل حسابات الإدارة المفعّلة
    public static function toAdmins(string $type, string $title, ?string $body = null, ?string $url = null, string $level = 'normal'): void
    {
        self::send(Admin::where('is_active', true)->get(), new AppNotification($type, $title, $body, $url, $level));
    }

    private static function send(iterable $users, AppNotification $notification): void
    {
        try {
            Notification::send(collect($users)->filter(), $notification);
        } catch (\Throwable $e) {
            Log::error('In-app notification failed', ['title' => $notification->title, 'error' => $e->getMessage()]);
        }
    }
}
