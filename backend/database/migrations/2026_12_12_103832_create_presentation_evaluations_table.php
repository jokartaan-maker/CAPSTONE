<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // تقييم عضو اللجنة لطالب واحد في العرض النهائي (كل طالب يُقيَّم وحده)
        Schema::create('presentation_evaluations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('team_id')->constrained('teams')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('students')->cascadeOnDelete();
            $table->foreignId('committee_member_id')->constrained('committee_members')->cascadeOnDelete();
            $table->decimal('presentation', 5, 2);                   // جودة العرض
            $table->decimal('technical', 5, 2);                      // الجانب التقني
            $table->decimal('qa', 5, 2);                             // الإجابة عن الأسئلة
            $table->text('feedback')->nullable();
            $table->timestamps();

            // عضو اللجنة يقيّم الطالب مرة واحدة في الفريق (والتعديل يستبدل التقييم)
            $table->unique(['team_id', 'student_id', 'committee_member_id'], 'pres_eval_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('presentation_evaluations');
    }
};
