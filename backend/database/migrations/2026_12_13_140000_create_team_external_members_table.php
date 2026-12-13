<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// أعضاء الفريق غير المسجّلين بالمنصة (اسم + بريد فقط)
// عند تسجيل الشخص بنفس البريد يُنقل إلى team_members ويُحذف سجله من هنا
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('team_external_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('team_id')->constrained('teams')->cascadeOnDelete();             // حذف الفريق يحذفهم
            $table->foreignId('academic_term_id')->constrained('academic_terms')->restrictOnDelete();
            $table->foreignId('added_by')->nullable()->constrained('students')->nullOnDelete(); // القائد الذي أضافه

            $table->string('name', 100);
            $table->string('email', 100);
            $table->timestamps();

            // البريد مرة واحدة في كل فصل: لا يُضاف نفس الشخص لفريقين ولا مرتين لنفس الفريق
            $table->unique(['email', 'academic_term_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('team_external_members');
    }
};
