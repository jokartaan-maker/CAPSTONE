<?php

namespace Database\Seeders;

use App\Models\Admin;
use Illuminate\Database\Seeder;

// كلمة مرور حسابات الإدارة التجريبية: Admin@2026
class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $admins = [
            ['email' => 'admin@aspu.edu.sy',     'name' => 'إدارة الكلية',     'is_active' => true],
            // لاختبار منع الدخول: حساب معطّل
            ['email' => 'old.admin@aspu.edu.sy', 'name' => 'حساب إداري سابق', 'is_active' => false],
        ];

        foreach ($admins as $admin) {
            Admin::updateOrCreate(
                ['email' => $admin['email']],
                $admin + ['password' => 'Admin@2026', 'phone' => null]
            );
        }
    }
}
