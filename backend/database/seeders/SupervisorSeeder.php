<?php

namespace Database\Seeders;

use App\Models\Supervisor;
use Illuminate\Database\Seeder;

// كلمة مرور كل المشرفين التجريبيين: Supervisor@2026
class SupervisorSeeder extends Seeder
{
    public function run(): void
    {
        $supervisors = [
            // ----- مقبولون (يستطيعون الدخول) -----
            [
                'email'               => 'k.ismail@aspu.edu.sy',
                'employee_number'     => 'EMP-0101',
                'name'                => 'د. خالد إسماعيل',
                'academic_title'      => 'associate_professor',
                'department'          => 'هندسة البرمجيات',
                'specialization'      => 'هندسة البرمجيات ونظم المعلومات',
                'research_interests'  => ['هندسة المتطلبات', 'معمارية البرمجيات', 'قواعد البيانات'],
                'max_teams'           => 4,
                'registration_status' => 'approved',
            ],
            [
                'email'               => 's.alhassan@aspu.edu.sy',
                'employee_number'     => 'EMP-0102',
                'name'                => 'د. سارة الحسن',
                'academic_title'      => 'assistant_professor',
                'department'          => 'الذكاء الاصطناعي',
                'specialization'      => 'تعلم الآلة ومعالجة اللغات الطبيعية',
                'research_interests'  => ['تعلم الآلة', 'معالجة اللغة العربية'],
                'max_teams'           => 3,
                'registration_status' => 'approved',
            ],
            [
                'email'               => 'm.daher@aspu.edu.sy',
                'employee_number'     => 'EMP-0103',
                'name'                => 'م. مازن ضاهر',
                'academic_title'      => 'lecturer',
                'department'          => 'الشبكات وأمن المعلومات',
                'specialization'      => 'أمن الشبكات والحوسبة السحابية',
                'research_interests'  => ['أمن المعلومات', 'الحوسبة السحابية'],
                'max_teams'           => 2,
                'registration_status' => 'approved',
            ],

            // ----- لاختبار منع الدخول -----
            [
                'email'               => 'r.khalil@aspu.edu.sy',
                'employee_number'     => 'EMP-0248',
                'name'                => 'د. رامي خليل',
                'academic_title'      => 'assistant_professor',
                'department'          => 'نظم المعلومات',
                'specialization'      => 'نظم المعلومات الإدارية',
                'research_interests'  => [],
                'max_teams'           => 3,
                'registration_status' => 'pending',     // بانتظار موافقة الإدارة
            ],
            [
                'email'               => 'n.saleh@aspu.edu.sy',
                'employee_number'     => 'EMP-0249',
                'name'                => 'م. نور صالح',
                'academic_title'      => 'lecturer',
                'department'          => 'هندسة الحاسوب',
                'specialization'      => 'الأنظمة المضمّنة',
                'research_interests'  => [],
                'max_teams'           => 2,
                'registration_status' => 'rejected',    // رُفض طلبه
                'rejection_reason'    => 'الرقم الوظيفي غير مطابق لسجلات الكلية',
            ],
        ];

        foreach ($supervisors as $data) {
            Supervisor::updateOrCreate(
                ['email' => $data['email']],
                $data + [
                    'password'         => 'Supervisor@2026',
                    'is_active'        => true,
                    'rejection_reason' => null,
                    'reviewed_at'      => $data['registration_status'] === 'pending' ? null : now(),
                ],
            );
        }
    }
}
