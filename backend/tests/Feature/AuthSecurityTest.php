<?php

namespace Tests\Feature;

use App\Models\Student;
use Tests\TestCase;

// الدخول وحماية الحسابات: القفل بعد المحاولات الخاطئة، الحساب المعطّل، التوكن، ترويسات الأمان
class AuthSecurityTest extends TestCase
{
    private function login(string $role, string $email, string $password)
    {
        return $this->postJson("/api/{$role}/login", ['email' => $email, 'password' => $password]);
    }

    public function test_login_with_correct_password_returns_token(): void
    {
        $this->login('student', 'yazan@aspu.edu.sy', 'Student@2026')
            ->assertOk()
            ->assertJsonStructure(['token', 'expires_at', 'student' => ['id', 'email']]);
    }

    public function test_wrong_password_returns_401_without_revealing_which_field(): void
    {
        $this->login('student', 'yazan@aspu.edu.sy', 'Wrong@1234')
            ->assertStatus(401)
            ->assertJsonPath('message', 'البريد الإلكتروني أو كلمة المرور غير صحيحة');

        // بريد غير موجود: نفس الرسالة تماماً (لا نكشف أي البريدات مسجّلة)
        $this->login('student', 'nobody@aspu.edu.sy', 'Wrong@1234')
            ->assertStatus(401)
            ->assertJsonPath('message', 'البريد الإلكتروني أو كلمة المرور غير صحيحة');
    }

    public function test_account_is_locked_after_five_wrong_attempts_even_with_correct_password(): void
    {
        for ($i = 1; $i <= 5; $i++) {
            $this->login('admin', 'admin@aspu.edu.sy', 'Wrong@1234')->assertStatus(401);
        }

        // السادسة بكلمة المرور الصحيحة: مرفوضة، وإلا عرف المهاجم أنه وجدها
        $this->login('admin', 'admin@aspu.edu.sy', 'Admin@2026')
            ->assertStatus(429)
            ->assertJsonStructure(['message', 'retry_after']);
    }

    public function test_lock_is_per_account_not_per_device(): void
    {
        for ($i = 1; $i <= 5; $i++) {
            $this->login('admin', 'admin@aspu.edu.sy', 'Wrong@1234');
        }

        // نفس الجهاز، حساب آخر: يدخل عادي
        $this->login('student', 'lina@aspu.edu.sy', 'Student@2026')->assertOk();
    }

    public function test_successful_login_resets_the_failure_counter(): void
    {
        for ($i = 1; $i <= 4; $i++) {
            $this->login('supervisor', 'k.ismail@aspu.edu.sy', 'Wrong@1234');
        }
        $this->login('supervisor', 'k.ismail@aspu.edu.sy', 'Supervisor@2026')->assertOk();

        // العدّاد صُفّر: 4 محاولات خاطئة جديدة لا تقفل الحساب
        for ($i = 1; $i <= 4; $i++) {
            $this->login('supervisor', 'k.ismail@aspu.edu.sy', 'Wrong@1234')->assertStatus(401);
        }
    }

    public function test_deactivated_student_cannot_login(): void
    {
        Student::where('email', 'karam@aspu.edu.sy')->update(['is_active' => false]);

        $this->login('student', 'karam@aspu.edu.sy', 'Student@2026')->assertForbidden();
    }

    public function test_pending_and_rejected_supervisors_cannot_login(): void
    {
        $this->login('supervisor', 'r.khalil@aspu.edu.sy', 'Supervisor@2026')->assertForbidden();

        $this->login('supervisor', 'n.saleh@aspu.edu.sy', 'Supervisor@2026')
            ->assertForbidden()
            ->assertJsonPath('registration_status', 'rejected');
    }

    public function test_token_stops_working_after_logout(): void
    {
        $token = $this->login('student', 'yazan@aspu.edu.sy', 'Student@2026')->json('token');

        $this->withToken($token)->postJson('/api/student/logout')->assertOk();
        $this->asGuest();

        $this->withToken($token)->getJson('/api/student/me')->assertUnauthorized();
    }

    public function test_request_without_token_is_rejected(): void
    {
        $this->getJson('/api/student/my-team')
            ->assertUnauthorized()
            ->assertJsonPath('message', 'غير مصرّح، يرجى تسجيل الدخول');
    }

    public function test_security_headers_are_present_on_responses(): void
    {
        $this->getJson('/api/student/register-options')
            ->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'DENY')
            ->assertHeader('Referrer-Policy', 'no-referrer')
            ->assertHeaderMissing('X-Powered-By');
    }

    public function test_default_laravel_user_route_is_removed(): void
    {
        $this->asStudent('yazan');

        $this->getJson('/api/user')->assertNotFound();
    }

    public function test_forgot_password_is_limited_per_email_not_per_network(): void
    {
        // 8 طلاب مختلفين من نفس الشبكة: لا أحد يُحجب
        for ($i = 1; $i <= 8; $i++) {
            $this->postJson('/api/student/forgot-password', ['email' => "student{$i}@aspu.edu.sy"])->assertOk();
        }

        // نفس البريد أكثر من 5 مرات في الدقيقة: يُحجب
        for ($i = 1; $i <= 5; $i++) {
            $this->postJson('/api/student/forgot-password', ['email' => 'same@aspu.edu.sy'])->assertOk();
        }
        $this->postJson('/api/student/forgot-password', ['email' => 'same@aspu.edu.sy'])->assertStatus(429);
    }
}
