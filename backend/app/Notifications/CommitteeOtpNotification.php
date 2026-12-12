<?php

namespace App\Notifications;

// رمز استعادة كلمة المرور لعضو اللجنة
// نفس محتوى إيميل المشرف تماماً (القالب عام: "مرحباً {الاسم}")، لذلك نرث منه
class CommitteeOtpNotification extends SupervisorOtpNotification
{
}
