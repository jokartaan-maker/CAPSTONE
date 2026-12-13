<?php

namespace Tests\Feature;

use App\Models\SupervisorNote;
use App\Models\Task;
use App\Models\Team;
use Tests\TestCase;

// لا أحد يرى أو يعدّل بيانات غيره، والرد 404 (لا نكشف حتى وجود المورد)
// بيانات التجربة: فريق 1 «فريق المبرمجين» (المشرف خالد، القائد أحمد)
//                 فريق 2 «فريق الذكاء»   (المشرفة سارة، القائد يزن)
class OwnershipTest extends TestCase
{
    public function test_supervisor_cannot_open_a_team_of_another_supervisor(): void
    {
        $this->asSupervisor('s.alhassan');     // سارة: مشرفة فريق 2

        $this->getJson('/api/supervisor/teams/2')->assertOk();
        $this->getJson('/api/supervisor/teams/1')->assertNotFound();
        $this->postJson('/api/supervisor/teams/1/approve')->assertNotFound();
    }

    public function test_supervisor_cannot_grade_or_download_submission_of_another_supervisor(): void
    {
        $this->asSupervisor('s.alhassan');     // التسليمات كلها لفريق 1 (خالد)

        $this->postJson('/api/supervisor/submissions/3/grade', ['grade' => 10, 'feedback' => 'عمل جيد جداً'])->assertNotFound();
        $this->getJson('/api/supervisor/submissions/3/download')->assertNotFound();
    }

    public function test_student_cannot_download_submission_of_another_team(): void
    {
        $this->asStudent('yazan');             // فريق 2

        $this->getJson('/api/student/submissions/1/download')->assertNotFound();
    }

    public function test_student_cannot_touch_tasks_of_another_team(): void
    {
        $task = Task::create([
            'team_id'    => 1,
            'title'      => 'مهمة فريق المبرمجين',
            'created_by_student_id' => 2,
            'status'     => 'todo',
            'priority'   => 'medium',
        ]);

        $this->asStudent('yazan');             // قائد فريق 2

        $this->patchJson("/api/student/team/tasks/{$task->id}/status", ['status' => 'done'])->assertNotFound();
        $this->deleteJson("/api/student/team/tasks/{$task->id}")->assertNotFound();
        $this->assertDatabaseHas('tasks', ['id' => $task->id, 'status' => 'todo']);
    }

    public function test_student_cannot_read_supervisor_notes_of_another_team(): void
    {
        $note = SupervisorNote::create([
            'team_id'       => 1,
            'supervisor_id' => 1,
            'title'         => 'ملاحظة لفريق المبرمجين',
            'body'          => 'راجعوا مخطط قاعدة البيانات',
            'priority'      => 'normal',
            'status'        => 'open',
        ]);

        $this->asStudent('yazan');

        $this->getJson("/api/student/team/notes/{$note->id}")->assertNotFound();
        $this->postJson("/api/student/team/notes/{$note->id}/replies", ['body' => 'رد من فريق آخر'])->assertNotFound();
    }

    public function test_leader_cannot_remove_member_of_another_team(): void
    {
        $this->asStudent('yazan');

        $this->deleteJson('/api/student/team/members/3')->assertNotFound();     // لينا في فريق 1
        $this->assertDatabaseHas('team_members', ['team_id' => 1, 'student_id' => 3]);
    }

    public function test_my_team_shows_only_my_own_team(): void
    {
        $this->asStudent('lina');

        $this->getJson('/api/student/my-team')
            ->assertOk()
            ->assertJsonPath('team.id', 1)
            ->assertJsonPath('team.name', Team::find(1)->name);
    }
}
