<?php

namespace App\Notifications;

// تنبيه تغيير كلمة المرور للمشرف
// نفس محتوى تنبيه الطالب تماماً (رسالته عامة)، لذلك نرث منه بدل تكرار الكود
class SupervisorPasswordChangedNotification extends StudentPasswordChangedNotification
{
}
