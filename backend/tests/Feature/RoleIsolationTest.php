<?php

namespace Tests\Feature;

use Tests\TestCase;

// كل دور في حدوده: توكن دور على روابط دور آخر يُرفض، وصلاحيات رئيس اللجنة للرئيس فقط
class RoleIsolationTest extends TestCase
{
    public function test_student_token_cannot_access_other_roles(): void
    {
        $this->asStudent('yazan');

        $this->getJson('/api/supervisor/teams')->assertForbidden();
        $this->getJson('/api/committee/ideas')->assertForbidden();
        $this->getJson('/api/admin/students')->assertForbidden();
    }

    public function test_supervisor_token_cannot_access_other_roles(): void
    {
        $this->asSupervisor('k.ismail');

        $this->getJson('/api/student/my-team')->assertForbidden();
        $this->getJson('/api/committee/evaluations')->assertForbidden();
        $this->getJson('/api/admin/supervisors')->assertForbidden();
    }

    public function test_committee_token_cannot_access_admin(): void
    {
        $this->asCommittee('y.najjar');

        $this->getJson('/api/admin/statistics/people')->assertForbidden();
        $this->postJson('/api/admin/supervisors/4/approve')->assertForbidden();
    }

    public function test_admin_token_cannot_act_as_student(): void
    {
        $this->asAdmin();

        $this->postJson('/api/student/teams', ['name' => 'فريق الإدارة', 'idea_id' => 3])->assertForbidden();
    }

    public function test_only_committee_chair_can_finalize_grades(): void
    {
        $this->asCommittee('h.ali');     // عضو عادي

        $this->postJson('/api/committee/evaluations/teams/1/finalize')->assertForbidden();
        $this->postJson('/api/committee/evaluations/teams/1/reopen')->assertForbidden();
    }

    public function test_committee_permissions_reflect_role(): void
    {
        $this->asCommittee('y.najjar');
        $this->getJson('/api/committee/profile')->assertJsonPath('permissions.finalize_grades', true);

        $this->asCommittee('h.ali');
        $this->getJson('/api/committee/profile')->assertJsonPath('permissions.finalize_grades', false);
    }

    public function test_only_team_leader_can_manage_the_team(): void
    {
        $this->asStudent('hala');      // عضو عادي في فريق الذكاء

        $this->postJson('/api/student/team/invitations', ['student_id' => 1])->assertForbidden();
        $this->postJson('/api/student/team/external-members', ['name' => 'نور الهدى', 'email' => 'nour@aspu.edu.sy'])->assertForbidden();
        $this->postJson('/api/student/team/tasks', ['title' => 'مهمة تجريبية'])->assertForbidden();
    }
}
