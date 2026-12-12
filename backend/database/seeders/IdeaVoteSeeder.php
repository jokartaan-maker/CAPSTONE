<?php

namespace Database\Seeders;

use App\Models\CommitteeMember;
use App\Models\Idea;
use App\Models\IdeaVote;
use Illuminate\Database\Seeder;

// أصوات تجريبية للجنة:
// - كل فكرة معتمدة: ياسر وهبة موافقان (حتى تكون كل فكرة معتمدة مبرَّرة بأصواتها)
// - IDEA-007 (قيد المراجعة): هبة موافقة ← تحتاج صوتاً آخر
// - IDEA-008 (مرفوضة): ياسر ووسيم رافضان مع السبب
// - IDEA-010 (قيد المراجعة): بلا أصوات
class IdeaVoteSeeder extends Seeder
{
    public function run(): void
    {
        $yaser = CommitteeMember::where('email', 'y.najjar@aspu.edu.sy')->firstOrFail();
        $hiba  = CommitteeMember::where('email', 'h.ali@aspu.edu.sy')->firstOrFail();
        $wasim = CommitteeMember::where('email', 'w.haddad@aspu.edu.sy')->firstOrFail();

        $votes = [
            ['IDEA-007', $hiba,  'approve', null],
            ['IDEA-008', $yaser, 'reject',  'الفكرة بسيطة جداً ولا تناسب مستوى مشروع تخرج'],
            ['IDEA-008', $wasim, 'reject',  'لا تحتوي على قاعدة بيانات أو تعدد مستخدمين'],
        ];

        foreach (Idea::where('status', 'approved')->pluck('code') as $code) {
            $votes[] = [$code, $yaser, 'approve', null];
            $votes[] = [$code, $hiba,  'approve', null];
        }

        foreach ($votes as [$code, $member, $vote, $reason]) {
            IdeaVote::updateOrCreate(
                [
                    'idea_id'             => Idea::where('code', $code)->firstOrFail()->id,
                    'committee_member_id' => $member->id,
                ],
                ['vote' => $vote, 'reason' => $reason],
            );
        }
    }
}
