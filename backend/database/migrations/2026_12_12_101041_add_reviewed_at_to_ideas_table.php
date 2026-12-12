<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ideas', function (Blueprint $table) {
            // وقت حسم الحالة بالتصويت (اعتماد أو رفض)، null إذا ما زالت قيد المراجعة
            $table->dateTime('reviewed_at')->nullable()->after('approved_at');   // dateTime وليس timestamp (MariaDB)
        });
    }

    public function down(): void
    {
        Schema::table('ideas', function (Blueprint $table) {
            $table->dropColumn('reviewed_at');
        });
    }
};
