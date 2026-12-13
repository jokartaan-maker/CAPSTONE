<?php

namespace Tests\Feature;

use App\Models\AcademicTerm;
use App\Models\TeamExternalMember;
use Tests\TestCase;

// قواعد التقييم: علامة المشرف، تقييم اللجنة، العلامة النهائية 60% مشرف + 40% لجنة، النجاح من 50
// بيانات التجربة: فريق 1 (المشرف خالد)، المراحل مجموعها 100
//   - المقترح (من 10): الإصدار 2 مقيَّم 9، والإصدار 1 قديم
//   - التحليل (من 20): التسليم 3 بانتظار التقييم
class GradingRulesTest extends TestCase
{
    public function test_grade_cannot_exceed_deadline_max_score(): void
    {
        $this->asSupervisor('k.ismail');

        $this->postJson('/api/supervisor/submissions/3/grade', ['grade' => 25, 'feedback' => 'عمل جيد جداً'])
            ->assertUnprocessable();
    }

    public function test_only_latest_version_can_be_graded(): void
    {
        $this->asSupervisor('k.ismail');

        $this->postJson('/api/supervisor/submissions/1/grade', ['grade' => 8, 'feedback' => 'عمل جيد جداً'])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'يمكن تقييم آخر إصدار فقط، هذا إصدار قديم');
    }

    public function test_committee_cannot_evaluate_team_not_approved_by_supervisor(): void
    {
        $this->asCommittee('y.najjar');    // فريق 1 ما زال «قيد مراجعة المشرف»

        $this->postJson('/api/committee/evaluations/teams/1', $this->evaluations([2 => [30, 40, 30]]))
            ->assertUnprocessable();
    }

    public function test_finalization_is_blocked_until_all_conditions_are_met(): void
    {
        $this->approveTeamOne();

        $this->asCommittee('y.najjar');
        $response = $this->postJson('/api/committee/evaluations/teams/1/finalize')->assertUnprocessable();

        // تسليم بانتظار المشرف + كل طالب ينقصه تقييمان
        $this->assertContains('يوجد 1 تسليم بانتظار تقييم المشرف', $response->json('blockers'));
        $this->assertCount(5, $response->json('blockers'));
    }

    public function test_external_member_blocks_finalization(): void
    {
        $this->prepareTeamOneForFinalization();

        TeamExternalMember::create([
            'team_id' => 1, 'academic_term_id' => AcademicTerm::current()->id, 'name' => 'نور الهدى', 'email' => 'nour@aspu.edu.sy',
        ]);

        $this->asCommittee('y.najjar');
        $this->postJson('/api/committee/evaluations/teams/1/finalize')
            ->assertUnprocessable()
            ->assertJsonPath('blockers.0', 'في الفريق عضو غير مسجّل (نور الهدى)، يجب أن يسجّل في المنصة أولاً');
    }

    public function test_final_grade_is_60_percent_supervisor_40_percent_committee_and_pass_mark_is_50(): void
    {
        $this->prepareTeamOneForFinalization();

        $this->asCommittee('y.najjar');
        $this->postJson('/api/committee/evaluations/teams/1/finalize')->assertOk();

        // علامة المشرف = (9 + 16) من 100 = 25
        // أحمد: اللجنة 100 ← 25×0.6 + 100×0.4 = 15 + 40 = 55 ← ناجح
        $this->asStudent('ahmad');
        $this->getJson('/api/student/final-grade')
            ->assertOk()
            ->assertJsonPath('is_published', true)
            ->assertJsonPath('final_grade.supervisor_score', 25)
            ->assertJsonPath('final_grade.committee_score', 100)
            ->assertJsonPath('final_grade.final_score', 55)
            ->assertJsonPath('final_grade.passed', true);

        // لينا: اللجنة 70 ← 15 + 28 = 43 ← راسبة
        $this->asStudent('lina');
        $this->getJson('/api/student/final-grade')
            ->assertJsonPath('final_grade.final_score', 43)
            ->assertJsonPath('final_grade.passed', false);
    }

    public function test_supervisor_cannot_change_grades_after_finalization(): void
    {
        $this->prepareTeamOneForFinalization();

        $this->asCommittee('y.najjar');
        $this->postJson('/api/committee/evaluations/teams/1/finalize')->assertOk();

        $this->asSupervisor('k.ismail');
        $this->postJson('/api/supervisor/submissions/3/grade', ['grade' => 20, 'feedback' => 'تعديل بعد الاعتماد'])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'اعتمدت اللجنة العلامات النهائية لهذا الفريق، لا يمكن تعديل التقييم');
    }

    public function test_final_grade_is_hidden_before_finalization(): void
    {
        $this->asStudent('ahmad');

        $this->getJson('/api/student/final-grade')
            ->assertOk()
            ->assertJsonPath('is_published', false);
    }

    // ---------- تجهيز البيانات ----------

    // المشرف خالد يعتمد فريق 1
    private function approveTeamOne(): void
    {
        $this->asSupervisor('k.ismail');
        $this->postJson('/api/supervisor/teams/1/approve')->assertOk();
    }

    // فريق جاهز للاعتماد: معتمد، تسليم التحليل مقيَّم 16 من 20، وكل طالب قيّمه عضوان
    private function prepareTeamOneForFinalization(): void
    {
        $this->approveTeamOne();

        $this->postJson('/api/supervisor/submissions/3/grade', ['grade' => 16, 'feedback' => 'تحليل جيد، ينقصه مخطط الحالات'])
            ->assertOk();

        // أحمد 100، لينا 70، عمر 80، راما 90 (من كل عضو)
        $scores = [2 => [30, 40, 30], 3 => [20, 30, 20], 4 => [25, 30, 25], 5 => [25, 40, 25]];

        foreach (['y.najjar', 'h.ali'] as $member) {
            $this->asCommittee($member);
            $this->postJson('/api/committee/evaluations/teams/1', $this->evaluations($scores))->assertOk();
        }
    }

    // [student_id => [presentation, technical, qa]]
    private function evaluations(array $scores): array
    {
        return ['evaluations' => collect($scores)->map(fn ($s, $id) => [
            'student_id'   => $id,
            'presentation' => $s[0],
            'technical'    => $s[1],
            'qa'           => $s[2],
        ])->values()->all()];
    }
}
