<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // العلامات النهائية المعتمدة: تُحفظ لحظة الاعتماد كما هي (لا تتغير إلا بإلغاء الاعتماد)
        Schema::create('final_grades', function (Blueprint $table) {
            $table->id();
            $table->foreignId('team_id')->constrained('teams')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->decimal('supervisor_score', 5, 2);               // علامة المشرف من 100 (مشتركة للفريق)
            $table->decimal('committee_score', 5, 2);                // علامة اللجنة من 100 (خاصة بالطالب)
            $table->decimal('final_score', 5, 2);                    // النهائية حسب النسب
            $table->boolean('passed');
            $table->unsignedTinyInteger('evaluators_count');          // عدد من قيّمه من اللجنة
            $table->timestamps();

            $table->unique(['team_id', 'student_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('final_grades');
    }
};
