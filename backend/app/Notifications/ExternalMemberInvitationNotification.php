<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

// إيميل لشخص غير مسجّل أضافه قائد فريق: سجّل بهذا البريد لتنضم تلقائياً
class ExternalMemberInvitationNotification extends Notification
{
    public function __construct(
        private readonly string $memberName,
        private readonly string $leaderName,
        private readonly string $teamName,
    ) {
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('أُضفت إلى فريق مشروع تخرج — نظام إدارة مشاريع التخرج')
            ->greeting('مرحباً ' . $this->memberName)
            ->line($this->leaderName . ' أضافك إلى فريق «' . $this->teamName . '» في نظام إدارة مشاريع التخرج.')
            ->line('سجّل في المنصة بهذا البريد الإلكتروني نفسه، وستنضم إلى الفريق تلقائياً بعد التسجيل.')
            ->action('إنشاء حساب', config('students.register_url'))
            ->salutation('نظام إدارة مشاريع التخرج');
    }
}
