<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('teams', function (Blueprint $table) {
            // اعتماد العلامات النهائية من رئيس اللجنة
            $table->dateTime('grades_finalized_at')->nullable()->after('reviewed_at');   // dateTime وليس timestamp (MariaDB)
            $table->foreignId('grades_finalized_by')->nullable()->after('grades_finalized_at')
                ->constrained('committee_members')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('teams', function (Blueprint $table) {
            $table->dropConstrainedForeignId('grades_finalized_by');
            $table->dropColumn('grades_finalized_at');
        });
    }
};
