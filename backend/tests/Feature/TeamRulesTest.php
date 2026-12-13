<?php

namespace Tests\Feature;

use App\Models\Student;
use App\Models\TeamExternalMember;
use App\Models\TeamMember;
use App\Notifications\AppNotification;
use App\Notifications\ExternalMemberInvitationNotification;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

// قواعد الفرق: السعة، الأعضاء غير المسجّلين، الربط عند التسجيل، الحد الأدنى للاعتماد
// بيانات التجربة: فريق 1 ممتلئ (4 من 4)، فريق 2 = يزن + هالة + سامر (غير مسجّل)، ودعوة معلّقة لمحمد
class TeamRulesTest extends TestCase
{
    public function test_full_team_rejects_join_requests(): void
    {
        $this->asStudent('mohamad');     // بلا فريق

        $this->postJson('/api/student/teams/1/join-requests')
            ->assertUnprocessable()
            ->assertJsonPath('message', 'الفريق ممتلئ، لا يمكن إرسال طلب انضمام');
    }

    public function test_student_cannot_create_second_team_in_same_term(): void
    {
        $this->asStudent('lina');        // عضو في فريق 1

        $this->postJson('/api/student/teams', ['name' => 'فريق جديد', 'idea_id' => 3])->assertUnprocessable();
    }

    public function test_external_members_count_in_seats(): void
    {
        $this->asStudent('yazan');

        $this->getJson('/api/student/my-team')
            ->assertOk()
            ->assertJsonPath('team.members_count', 3)          // يزن + هالة + سامر
            ->assertJsonPath('team.registered_count', 2)
            ->assertJsonPath('team.external_count', 1)
            ->assertJsonPath('team.free_seats', 1)
            ->assertJsonPath('team.external_members.0.email', 'samer@aspu.edu.sy');
    }

    public function test_pending_invitations_reserve_free_seats(): void
    {
        $this->asStudent('yazan');       // مقعد شاغر واحد، ودعوة معلّقة لمحمد

        $this->postJson('/api/student/team/external-members', ['name' => 'نور الهدى', 'email' => 'nour@aspu.edu.sy'])
            ->assertUnprocessable();
    }

    public function test_leader_adds_external_member_and_invitation_email_is_sent(): void
    {
        $this->asStudent('yazan');
        $this->deleteJson('/api/student/join-requests/2')->assertOk();      // إلغاء دعوة محمد

        $this->postJson('/api/student/team/external-members', ['name' => 'نور الهدى', 'email' => ' Nour@ASPU.edu.sy '])
            ->assertCreated()
            ->assertJsonPath('external_member.email', 'nour@aspu.edu.sy')    // يُحفظ بأحرف صغيرة
            ->assertJsonPath('team.members_count', 4)
            ->assertJsonPath('team.free_seats', 0);

        Notification::assertSentOnDemand(ExternalMemberInvitationNotification::class);

        // الفريق امتلأ: طلب كرم المعلّق رُفض تلقائياً
        $this->assertDatabaseHas('join_requests', ['id' => 1, 'status' => 'rejected']);
    }

    public function test_external_member_email_of_registered_student_is_rejected(): void
    {
        $this->asStudent('yazan');

        $this->postJson('/api/student/team/external-members', ['name' => 'لينا', 'email' => 'lina@aspu.edu.sy'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    public function test_external_member_cannot_be_added_twice(): void
    {
        $this->asStudent('yazan');

        $this->postJson('/api/student/team/external-members', ['name' => 'سامر', 'email' => 'samer@aspu.edu.sy'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'هذا الشخص مضاف إلى فريقك بالفعل');
    }

    public function test_registering_with_external_email_links_student_to_team(): void
    {
        $this->postJson('/api/student/register', [
            'name'                  => 'سامر الأحمد',
            'email'                 => 'samer@aspu.edu.sy',
            'password'              => 'Student@2026',
            'password_confirmation' => 'Student@2026',
            'university_number'     => '20269999',
            'major'                 => config('students.majors')[0],
            'study_year'            => 5,
            'terms'                 => true,
        ])->assertCreated();

        $samer = Student::where('email', 'samer@aspu.edu.sy')->firstOrFail();

        // انتقل إلى الأعضاء المسجّلين، والسجل المؤقت حُذف
        $this->assertDatabaseHas('team_members', ['team_id' => 2, 'student_id' => $samer->id, 'role' => 'member']);
        $this->assertSame(0, TeamExternalMember::count());

        // القائد وصله إشعار
        Notification::assertSentTo(Student::find(6), AppNotification::class);
    }

    public function test_supervisor_approval_counts_external_members_toward_minimum(): void
    {
        TeamMember::where('team_id', 2)->where('student_id', 7)->delete();   // هالة تغادر: يزن + سامر (غير مسجّل)

        $this->asSupervisor('s.alhassan');
        $this->postJson('/api/supervisor/teams/2/approve')->assertOk();

        $this->assertDatabaseHas('teams', ['id' => 2, 'status' => 'active']);
    }

    public function test_team_with_one_member_cannot_be_approved(): void
    {
        TeamMember::where('team_id', 2)->where('student_id', 7)->delete();
        TeamExternalMember::query()->delete();                               // يزن وحده

        $this->asSupervisor('s.alhassan');
        $this->postJson('/api/supervisor/teams/2/approve')
            ->assertUnprocessable()
            ->assertJsonPath('message', 'لا يمكن اعتماد فريق فيه أقل من 2 أعضاء');
    }

    public function test_leader_must_transfer_leadership_before_leaving(): void
    {
        $this->asStudent('yazan');

        $this->postJson('/api/student/team/leave')
            ->assertUnprocessable()
            ->assertJsonPath('message', 'أنت قائد الفريق، انقل القيادة لعضو آخر قبل المغادرة');
    }
}
