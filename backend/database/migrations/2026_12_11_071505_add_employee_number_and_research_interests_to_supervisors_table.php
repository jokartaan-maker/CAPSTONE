<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('supervisors', function (Blueprint $table) {
            // الرقم الوظيفي: nullable حتى لا تفشل الـ migration على مشرفين موجودين مسبقاً،
            // لكنه إلزامي عند التسجيل (في RegisterRequest)، و unique يمنع التكرار
            $table->string('employee_number', 30)->nullable()->unique()->after('email');

            // التخصصات البحثية: قائمة (JSON). التخصص الرئيسي يبقى في specialization
            $table->json('research_interests')->nullable()->after('specialization');
        });
    }

    public function down(): void
    {
        Schema::table('supervisors', function (Blueprint $table) {
            $table->dropUnique(['employee_number']);
            $table->dropColumn(['employee_number', 'research_interests']);
        });
    }
};
