<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// تقييم عضو لجنة لطالب في العرض النهائي
class PresentationEvaluation extends Model
{
    protected $fillable = [
        'team_id',
        'student_id',
        'committee_member_id',
        'presentation',
        'technical',
        'qa',
        'feedback',
    ];

    protected function casts(): array
    {
        return [
            'presentation' => 'float',
            'technical'    => 'float',
            'qa'           => 'float',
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

    public function member(): BelongsTo
    {
        return $this->belongsTo(CommitteeMember::class, 'committee_member_id');
    }

    // مجموع المعايير من 100
    public function total(): float
    {
        return round($this->presentation + $this->technical + $this->qa, 2);
    }
}
