<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // رموز استعادة كلمة مرور المشرفين (نفس تصميم student_otp_tokens بعد التحصين)
        Schema::create('supervisor_otp_tokens', function (Blueprint $table) {
            $table->string('email', 100)->primary();               // رمز واحد لكل بريد
            $table->string('otp');                                  // hash للرمز، وليس الرمز نفسه
            $table->unsignedTinyInteger('attempts')->default(0);   // المحاولات الخاطئة
            $table->string('reset_token')->nullable();             // hash، يُنشأ بعد التحقق من الرمز
            $table->dateTime('expires_at');                        // dateTime وليس timestamp (MariaDB)
            $table->dateTime('verified_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('supervisor_otp_tokens');
    }
};
