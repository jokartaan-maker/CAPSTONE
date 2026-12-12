<?php

namespace Database\Seeders;

use App\Models\CommitteeMember;
use Illuminate\Database\Seeder;

// كلمة مرور كل أعضاء اللجنة التجريبيين: Committee@2026
class CommitteeMemberSeeder extends Seeder
{
    public function run(): void
    {
        $members = [
            [
                'email'           => 'y.najjar@aspu.edu.sy',
                'employee_number' => 'EMP-0050',
                'name'            => 'د. ياسر النجار',
                'academic_title'  => 'professor',
                'department'      => 'هندسة البرمجيات',
                'role'            => 'chair',
                'is_active'       => true,
            ],
            [
                'email'           => 'h.ali@aspu.edu.sy',
                'employee_number' => 'EMP-0051',
                'name'            => 'د. هبة العلي',
                'academic_title'  => 'associate_professor',
                'department'      => 'نظم المعلومات',
                'role'            => 'member',
                'is_active'       => true,
            ],
            [
                'email'           => 'w.haddad@aspu.edu.sy',
                'employee_number' => 'EMP-0052',
                'name'            => 'د. وسيم حداد',
                'academic_title'  => 'assistant_professor',
                'department'      => 'هندسة الحاسوب',
                'role'            => 'member',
                'is_active'       => true,
            ],

            // ----- لاختبار منع الدخول: حساب معطّل -----
            [
                'email'           => 'f.omar@aspu.edu.sy',
                'employee_number' => 'EMP-0053',
                'name'            => 'د. فادي عمر',
                'academic_title'  => 'lecturer',
                'department'      => 'الذكاء الاصطناعي',
                'role'            => 'member',
                'is_active'       => false,
            ],
        ];

        foreach ($members as $member) {
            CommitteeMember::updateOrCreate(
                ['email' => $member['email']],
                $member + ['password' => 'Committee@2026', 'phone' => null]
            );
        }
    }
}
