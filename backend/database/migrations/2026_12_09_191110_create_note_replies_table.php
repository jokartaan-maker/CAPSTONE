<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // الردود على ملاحظات المشرف: من طالب أو من المشرف
        Schema::create('note_replies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('supervisor_note_id')->constrained('supervisor_notes')->cascadeOnDelete();

            // صاحب الرد: واحد منهما فقط
            $table->foreignId('student_id')->nullable()->constrained('students')->nullOnDelete();
            $table->foreignId('supervisor_id')->nullable()->constrained('supervisors')->nullOnDelete();

            $table->text('body');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('note_replies');
    }
};
