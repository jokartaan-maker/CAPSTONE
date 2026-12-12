<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // أصوات أعضاء اللجنة على الأفكار المقترحة
        Schema::create('idea_votes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('idea_id')->constrained('ideas')->cascadeOnDelete();
            $table->foreignId('committee_member_id')->constrained('committee_members')->cascadeOnDelete();
            $table->enum('vote', ['approve', 'reject']);
            $table->text('reason')->nullable();                     // إجباري عند الرفض
            $table->timestamps();

            $table->unique(['idea_id', 'committee_member_id']);    // صوت واحد لكل عضو على الفكرة
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('idea_votes');
    }
};
