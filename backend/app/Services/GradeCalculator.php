<?php

namespace App\Services;

use App\Models\Deadline;
use App\Models\FinalGrade;
use App\Models\PresentationEvaluation;
use App\Models\Submission;
use App\Models\Team;
use Illuminate\Support\Collection;

// حساب العلامات: علامة المشرف (من المراحل) + علامة اللجنة (من تقييمات العرض) = العلامة النهائية
// مكان واحد للحساب تستخدمه اللجنة عند العرض والاعتماد، فلا تختلف النتيجة بين شاشة وأخرى
class GradeCalculator
{
    // علامة المشرف للفريق: مجموع علامات آخر إصدار في كل مرحلة ÷ مجموع العلامات العظمى × 100
    // المرحلة غير المسلَّمة أو المُعادة = 0
    public function supervisor(Team $team): array
    {
        $deadlines = Deadline::where('academic_term_id', $team->academic_term_id)
            ->orderBy('due_at')
            ->get();

        $latest = Submission::where('team_id', $team->id)
            ->whereIn('deadline_id', $deadlines->pluck('id'))
            ->orderByDesc('version')
            ->get()
            ->groupBy('deadline_id')
            ->map->first();

        $items = $deadlines->map(function (Deadline $deadline) use ($latest) {
            /** @var Submission|null $submission */
            $submission = $latest->get($deadline->id);
            $status     = $submission ? $submission->reviewStatus() : 'not_submitted';

            return [
                'deadline_id'  => $deadline->id,
                'title'        => $deadline->title,
                'max_score'    => (int) $deadline->max_score,
                'status'       => $status,
                'status_label' => $submission ? $submission->reviewStatusLabel() : 'لم يسلّم',
                'grade'        => $status === 'graded' ? (float) $submission->grade : 0.0,
            ];
        })->values();

        $totalMax    = (int) $items->sum('max_score');
        $totalGrades = (float) $items->sum('grade');

        return [
            'items'         => $items,
            'total_grades'  => round($totalGrades, 2),
            'total_max'     => $totalMax,
            'score'         => $totalMax === 0 ? 0.0 : round($totalGrades * 100 / $totalMax, 2),
            'pending_count' => $items->where('status', 'pending')->count(),   // تمنع الاعتماد
        ];
    }

    // علامة اللجنة للطالب = معدّل مجموع تقييمات الأعضاء له (null إذا لم يقيّمه أحد)
    public function committee(Collection $evaluations): ?float
    {
        if ($evaluations->isEmpty()) {
            return null;
        }

        return round($evaluations->avg(fn ($e) => $e->total()), 2);
    }

    // النهائية = نسبة المشرف + نسبة اللجنة
    public function final(float $supervisorScore, float $committeeScore): float
    {
        $supervisorWeight = (float) config('committee.supervisor_weight');
        $committeeWeight  = (float) config('committee.committee_weight');

        return round(($supervisorScore * $supervisorWeight + $committeeScore * $committeeWeight) / 100, 2);
    }

    public function passed(float $finalScore): bool
    {
        return $finalScore >= (float) config('committee.pass_mark');
    }

    // العلامة النهائية المعتمدة كما يراها الطالب نفسه (null إذا لم تُعتمد)
    // تفصيل المعايير وملاحظات اللجنة بدون أسماء الأعضاء
    public function studentSummary(Team $team, int $studentId): ?array
    {
        if (! $team->isFinalized()) {
            return null;
        }

        $grade = FinalGrade::where('team_id', $team->id)->where('student_id', $studentId)->first();

        if (! $grade) {
            return null;
        }

        $evaluations = PresentationEvaluation::where('team_id', $team->id)
            ->where('student_id', $studentId)
            ->get();

        $criteria = collect(config('committee.evaluation_criteria'))
            ->map(fn ($c, $key) => [
                'key'     => $key,
                'label'   => $c['label'],
                'max'     => $c['max'],
                'average' => round((float) $evaluations->avg($key), 2),
            ])
            ->values();

        return [
            'supervisor_score'   => $grade->supervisor_score,
            'committee_score'    => $grade->committee_score,
            'final_score'        => $grade->final_score,
            'passed'             => $grade->passed,
            'result_label'       => $grade->resultLabel(),
            'supervisor_weight'  => (int) config('committee.supervisor_weight'),
            'committee_weight'   => (int) config('committee.committee_weight'),
            'pass_mark'          => (int) config('committee.pass_mark'),
            'criteria'           => $criteria,
            'committee_feedback' => $evaluations->pluck('feedback')->filter()->values(),
            'finalized_at'       => $team->grades_finalized_at?->toDateTimeString(),
        ];
    }
}
