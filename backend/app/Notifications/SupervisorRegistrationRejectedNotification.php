<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

// إيميل للمشرف: رفضت الإدارة طلب تسجيله، مع السبب
class SupervisorRegistrationRejectedNotification extends Notification
{
    public function __construct(public readonly string $reason)
    {
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('بخصوص طلب التسجيل — نظام إدارة مشاريع التخرج')
            ->greeting('مرحباً ' . $notifiable->name)
            ->line('نعتذر، لم توافق إدارة الكلية على طلب تسجيلك كمشرف.')
            ->line('السبب: ' . $this->reason)
            ->line('يمكنك التواصل مع الإدارة لتصحيح البيانات، وقد يُقبل طلبك بعد ذلك.')
            ->salutation('نظام إدارة مشاريع التخرج');
    }
}
