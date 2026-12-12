<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('supervisors', function (Blueprint $table) {
            // قرار الإدارة على طلب التسجيل
            $table->text('rejection_reason')->nullable()->after('registration_status');
            $table->dateTime('reviewed_at')->nullable()->after('rejection_reason');   // dateTime وليس timestamp (MariaDB)
        });
    }

    public function down(): void
    {
        Schema::table('supervisors', function (Blueprint $table) {
            $table->dropColumn(['rejection_reason', 'reviewed_at']);
        });
    }
};
