<?php

namespace Tests;

use App\Models\Admin;
use App\Models\CommitteeMember;
use App\Models\Student;
use App\Models\Supervisor;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;

// أساس كل الاختبارات:
// - قاعدة SQLite في الذاكرة (phpunit.xml)، تُنشأ من جديد لكل اختبار، ولا تلمس MySQL
// - تُملأ ببيانات الـ Seeders نفسها (يزن، فريق الذكاء، خالد، سارة...)
// - لا يُرسل أي إيميل أو إشعار حقيقي (Notification::fake)
abstract class TestCase extends BaseTestCase
{
    use RefreshDatabase;

    protected bool $seed = true;

    protected function setUp(): void
    {
        parent::setUp();

        Notification::fake();

        // كل الطلبات JSON مثل الواجهة
        $this->withHeaders(['Accept' => 'application/json']);
    }

    // ---------- الدخول كمستخدم من بيانات التجربة ----------

    protected function asStudent(string $name): Student
    {
        $student = Student::where('email', "{$name}@aspu.edu.sy")->firstOrFail();
        Sanctum::actingAs($student, ['student']);

        return $student;
    }

    protected function asSupervisor(string $username): Supervisor
    {
        $supervisor = Supervisor::where('email', "{$username}@aspu.edu.sy")->firstOrFail();
        Sanctum::actingAs($supervisor, ['supervisor']);

        return $supervisor;
    }

    protected function asCommittee(string $username): CommitteeMember
    {
        $member = CommitteeMember::where('email', "{$username}@aspu.edu.sy")->firstOrFail();
        Sanctum::actingAs($member, ['committee']);

        return $member;
    }

    protected function asAdmin(): Admin
    {
        $admin = Admin::where('email', 'admin@aspu.edu.sy')->firstOrFail();
        Sanctum::actingAs($admin, ['admin']);

        return $admin;
    }

    // نسيان المستخدم الحالي (لطلب بلا تسجيل دخول، أو بتوكن حقيقي)
    protected function asGuest(): void
    {
        $this->app['auth']->forgetGuards();
    }
}
