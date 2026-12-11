<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // ملاحظات المشرف على الفريق
        Schema::create('supervisor_notes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('team_id')->constrained('teams')->cascadeOnDelete();
            $table->foreignId('supervisor_id')->nullable()->constrained('supervisors')->nullOnDelete();

            $table->string('title', 150);
            $table->text('body');
            $table->enum('priority', ['normal', 'important', 'urgent'])->default('normal');

            // ربط اختياري: الملاحظة عامة، أو على تسليم، أو على مهمة
            $table->foreignId('submission_id')->nullable()->constrained('submissions')->nullOnDelete();
            $table->foreignId('task_id')->nullable()->constrained('tasks')->nullOnDelete();

            $table->enum('status', ['open', 'resolved'])->default('open');
            $table->dateTime('resolved_at')->nullable();                // dateTime وليس timestamp (MariaDB)
            $table->foreignId('resolved_by_student_id')->nullable()->constrained('students')->nullOnDelete();
            $table->foreignId('resolved_by_supervisor_id')->nullable()->constrained('supervisors')->nullOnDelete();

            $table->timestamps();

            $table->index(['team_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('supervisor_notes');
    }
};
