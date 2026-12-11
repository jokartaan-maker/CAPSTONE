<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('teams', function (Blueprint $table) {
            // forming = قيد المراجعة، active = معتمد، rejected = مرفوض، closed = مغلق
            $table->enum('status', ['forming', 'active', 'rejected', 'closed'])->default('forming')->change();

            $table->text('rejection_reason')->nullable()->after('status');   // سبب الرفض (من المشرف)
            $table->dateTime('reviewed_at')->nullable()->after('rejection_reason');   // وقت آخر اعتماد/رفض
        });
    }

    public function down(): void
    {
        Schema::table('teams', function (Blueprint $table) {
            $table->dropColumn(['rejection_reason', 'reviewed_at']);
            $table->enum('status', ['forming', 'active', 'closed'])->default('forming')->change();
        });
    }
};
