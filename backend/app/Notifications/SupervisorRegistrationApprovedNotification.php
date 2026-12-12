<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

// إيميل للمشرف: قبلت الإدارة طلب تسجيله
class SupervisorRegistrationApprovedNotification extends Notification
{
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('تم قبول طلب التسجيل — نظام إدارة مشاريع التخرج')
            ->greeting('مرحباً ' . $notifiable->name)
            ->line('وافقت إدارة الكلية على طلب تسجيلك كمشرف في نظام إدارة مشاريع التخرج.')
            ->line('يمكنك الآن تسجيل الدخول ببريدك الإلكتروني وكلمة المرور التي اخترتها عند التسجيل.')
            ->salutation('نظام إدارة مشاريع التخرج');
    }
}
