<?php

namespace Database\Seeders;

use App\Models\AcademicTerm;
use App\Models\Student;
use App\Models\Team;
use App\Models\TeamExternalMember;
use Illuminate\Database\Seeder;

// عضو غير مسجّل تجريبي: سامر في فريق الذكاء (أضافه القائد يزن)
// لتجربة الربط التلقائي: سجّل طالباً جديداً بالبريد samer@aspu.edu.sy
class TeamExternalMemberSeeder extends Seeder
{
    public function run(): void
    {
        $term   = AcademicTerm::current();
        $team   = Team::where('name', 'فريق الذكاء')->first();
        $leader = Student::where('email', 'yazan@aspu.edu.sy')->first();

        if (! $term || ! $team) {
            return;
        }

        TeamExternalMember::updateOrCreate(
            ['email' => 'samer@aspu.edu.sy', 'academic_term_id' => $term->id],
            ['team_id' => $team->id, 'added_by' => $leader?->id, 'name' => 'سامر الأحمد'],
        );
    }
}
