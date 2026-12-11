<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

// رمز استعادة كلمة المرور للمشرف
// يستخدم نفس قالب الإيميل الخاص بالطالب (نصه عام: "مرحباً {الاسم}")
class SupervisorOtpNotification extends Notification
{
    public function __construct(public readonly string $otp)
    {
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('رمز التحقق لاستعادة كلمة المرور — Capstone')
            ->view('emails.student.otp', [
                'studentName' => $notifiable->name,
                'otp'         => $this->otp,
            ]);
    }
}
