<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// العلامة النهائية المعتمدة لطالب
class FinalGrade extends Model
{
    protected $fillable = [
        'team_id',
        'student_id',
        'supervisor_score',
        'committee_score',
        'final_score',
        'passed',
        'evaluators_count',
    ];

    protected function casts(): array
    {
        return [
            'supervisor_score' => 'float',
            'committee_score'  => 'float',
            'final_score'      => 'float',
            'passed'           => 'boolean',
            'evaluators_count' => 'integer',
        ];
    }

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function resultLabel(): string
    {
        return $this->passed ? 'ناجح' : 'راسب';
    }
}
