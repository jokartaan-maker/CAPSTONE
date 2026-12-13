<?php

namespace Tests\Feature;

use App\Models\Student;
use App\Notifications\AppNotification;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

// قواعد اللجنة: التصويت على الأفكار، ومراحل التسليم
// بيانات التجربة: IDEA-010 (رقم 9) قيد المراجعة بلا أصوات واقترحها محمد، والفكرة 1 عليها فريق المبرمجين
//                 مجموع علامات المراحل = 100، والمرحلة 1 فيها تسليمات
class CommitteeRulesTest extends TestCase
{
    public function test_idea_needs_two_matching_votes_to_be_decided(): void
    {
        $this->asCommittee('y.najjar');
        $this->postJson('/api/committee/ideas/9/vote', ['vote' => 'approve'])->assertOk();
        $this->assertDatabaseHas('ideas', ['id' => 9, 'status' => 'pending']);      // صوت واحد لا يكفي

        $this->asCommittee('h.ali');
        $this->postJson('/api/committee/ideas/9/vote', ['vote' => 'approve'])->assertOk();
        $this->assertDatabaseHas('ideas', ['id' => 9, 'status' => 'approved']);

        // صاحب الفكرة وصله إشعار بالقرار
        Notification::assertSentTo(Student::where('email', 'mohamad@aspu.edu.sy')->first(), AppNotification::class);
    }

    public function test_split_votes_keep_idea_pending(): void
    {
        $this->asCommittee('y.najjar');
        $this->postJson('/api/committee/ideas/9/vote', ['vote' => 'approve'])->assertOk();

        $this->asCommittee('h.ali');
        $this->postJson('/api/committee/ideas/9/vote', ['vote' => 'reject', 'reason' => 'الفكرة مكررة مع مشروع سابق'])->assertOk();

        $this->assertDatabaseHas('ideas', ['id' => 9, 'status' => 'pending']);
    }

    public function test_reject_vote_requires_a_reason(): void
    {
        $this->asCommittee('y.najjar');

        $this->postJson('/api/committee/ideas/9/vote', ['vote' => 'reject'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['reason']);
    }

    public function test_vote_cannot_unapprove_an_idea_that_has_a_team(): void
    {
        $this->asCommittee('y.najjar');

        $this->postJson('/api/committee/ideas/1/vote', ['vote' => 'reject', 'reason' => 'محاولة إلغاء فكرة عليها فريق'])
            ->assertUnprocessable();

        $this->assertDatabaseHas('ideas', ['id' => 1, 'status' => 'approved']);
    }

    public function test_deadline_scores_cannot_exceed_100_in_total(): void
    {
        $this->asCommittee('w.haddad');      // كل الأعضاء يديرون المراحل

        $this->postJson('/api/committee/deadlines', [
            'title'     => 'مرحلة إضافية',
            'due_at'    => now()->addMonth()->toDateTimeString(),
            'max_score' => 5,
        ])->assertUnprocessable();
    }

    public function test_deadline_with_submissions_cannot_be_deleted(): void
    {
        $this->asCommittee('y.najjar');

        $this->deleteJson('/api/committee/deadlines/1')
            ->assertUnprocessable()
            ->assertJsonPath('message', 'لا يمكن حذف مرحلة فيها تسليمات، يمكنك تعديلها بدلاً من ذلك');
    }

    public function test_deadline_must_be_in_the_future_when_created(): void
    {
        $this->asCommittee('y.najjar');
        $this->deleteJson('/api/committee/deadlines/5')->assertOk();        // تحرير 20 علامة

        $this->postJson('/api/committee/deadlines', [
            'title'     => 'مرحلة بتاريخ قديم',
            'due_at'    => now()->subDay()->toDateTimeString(),
            'max_score' => 10,
        ])->assertUnprocessable()->assertJsonValidationErrors(['due_at']);
    }

    public function test_inactive_committee_member_cannot_login(): void
    {
        $this->postJson('/api/committee/login', ['email' => 'f.omar@aspu.edu.sy', 'password' => 'Committee@2026'])
            ->assertForbidden();
    }
}
