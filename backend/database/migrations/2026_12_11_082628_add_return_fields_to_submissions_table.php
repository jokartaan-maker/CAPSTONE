<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('submissions', function (Blueprint $table) {
            // "إعادة للتعديل": المشرف يطلب من الفريق رفع إصدار جديد
            $table->dateTime('returned_at')->nullable()->after('graded_at');   // dateTime وليس timestamp (MariaDB)
            $table->text('return_reason')->nullable()->after('returned_at');
        });
    }

    public function down(): void
    {
        Schema::table('submissions', function (Blueprint $table) {
            $table->dropColumn(['returned_at', 'return_reason']);
        });
    }
};
