<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            AdminSeeder::class,          // حسابات الإدارة
            StudentSeeder::class,
            AcademicTermSeeder::class,   // قبل الأفكار: كل فكرة تحتاج فصلاً
            SupervisorSeeder::class,     // قبل الأفكار: كل فكرة معتمدة لها مشرف
            CommitteeMemberSeeder::class, // أعضاء لجنة مشاريع التخرج (بدون ارتباط بغيرهم)
            IdeaSeeder::class,
            IdeaVoteSeeder::class,       // بعد الأفكار وأعضاء اللجنة: أصوات تجريبية
            TeamSeeder::class,           // بعد الأفكار: كل فريق على فكرة
            JoinRequestSeeder::class,    // بعد الفرق: طلبات ودعوات تجريبية
            TeamExternalMemberSeeder::class, // بعد الفرق: عضو غير مسجّل تجريبي
            TaskSeeder::class,           // بعد الفرق: مهام تجريبية
            DeadlineSeeder::class,       // مواعيد التسليم في الفصل الحالي
            SubmissionSeeder::class,     // بعد المواعيد والفرق: تسليمات تجريبية
            SupervisorNoteSeeder::class, // بعد التسليمات والمهام: ملاحظات المشرف
        ]);
    }
}
