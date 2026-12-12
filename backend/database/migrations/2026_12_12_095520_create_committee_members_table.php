<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // أعضاء لجنة مشاريع التخرج (حساباتهم تنشئها الإدارة، لا يوجد تسجيل ذاتي)
        Schema::create('committee_members', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->string('email', 100)->unique();
            $table->string('password');
            $table->string('employee_number', 30)->nullable()->unique();
            $table->string('phone', 20)->nullable();
            $table->enum('academic_title', ['professor', 'associate_professor', 'assistant_professor', 'lecturer']);
            $table->string('department', 100);
            $table->enum('role', ['chair', 'member'])->default('member');   // رئيس اللجنة / عضو
            $table->boolean('is_active')->default(true);                    // تعطيل الحساب من الإدارة
            $table->rememberToken();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('committee_members');
    }
};
