<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

// إيميل ترحيب لعضو اللجنة الجديد: يعيّن كلمة مروره بنفسه من "نسيت كلمة المرور"
class CommitteeWelcomeNotification extends Notification
{
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('مرحباً بك في لجنة مشاريع التخرج')
            ->greeting('مرحباً ' . $notifiable->name)
            ->line('أنشأت إدارة الكلية حسابك في نظام إدارة مشاريع التخرج بصفة: ' . $notifiable->roleLabel() . '.')
            ->line('بريد الدخول: ' . $notifiable->email)
            ->line('لتعيين كلمة المرور: افتح صفحة دخول اللجنة واختر «نسيت كلمة المرور»، وسيصلك رمز تحقق على هذا البريد.')
            ->salutation('نظام إدارة مشاريع التخرج');
    }
}
