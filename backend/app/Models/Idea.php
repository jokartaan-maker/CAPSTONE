<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Idea extends Model
{
    protected $fillable = [
        'code',
        'title',
        'field',
        'description',
        'problem',
        'features',
        'requirements',
        'tech_stack',
        'tags',
        'status',
        'academic_term_id',
        'supervisor_id',
        'proposed_by_student_id',
        'approved_at',
        'reviewed_at',
    ];

    protected function casts(): array
    {
        return [
            'features'     => 'array',
            'requirements' => 'array',
            'tech_stack'   => 'array',
            'tags'         => 'array',
            'approved_at'  => 'datetime',
            'reviewed_at'  => 'datetime',
        ];
    }

    // ---------- العلاقات ----------

    public function academicTerm(): BelongsTo
    {
        return $this->belongsTo(AcademicTerm::class);
    }

    public function supervisor(): BelongsTo
    {
        return $this->belongsTo(Supervisor::class);
    }

    // الطالب الذي اقترح الفكرة
    public function proposedBy(): BelongsTo
    {
        return $this->belongsTo(Student::class, 'proposed_by_student_id');
    }

    // الفريق الذي يعمل على الفكرة (فريق واحد فقط لكل فكرة)
    public function team(): HasOne
    {
        return $this->hasOne(Team::class);
    }

    // أصوات أعضاء اللجنة على الفكرة
    public function votes(): HasMany
    {
        return $this->hasMany(IdeaVote::class)->orderBy('created_at')->orderBy('id');
    }

    // ---------- Scopes (شروط جاهزة للاستعلام) ----------

    // Idea::approved() → الأفكار المعتمدة فقط
    public function scopeApproved(Builder $query): Builder
    {
        return $query->where('status', 'approved');
    }

    // Idea::inCurrentTerm() → أفكار الفصل الحالي فقط
    public function scopeInCurrentTerm(Builder $query): Builder
    {
        return $query->whereHas('academicTerm', fn (Builder $q) => $q->where('is_current', true));
    }

    // ---------- دوال مساعدة ----------

    public function statusLabel(): string
    {
        return [
            'pending'  => 'قيد المراجعة',
            'approved' => 'معتمدة',
            'rejected' => 'مرفوضة',
        ][$this->status] ?? $this->status;
    }

    // الحالة حسب الأصوات: تُحسم بعدد معيّن من الأصوات المتطابقة، وبأغلبية
    // مثال (المطلوب 2): موافق 2 / رافض 1 ← معتمدة، موافق 1 / رافض 1 ← قيد المراجعة
    public static function statusFromVotes(int $approve, int $reject): string
    {
        $required = (int) config('committee.votes_required', 2);

        return match (true) {
            $approve >= $required && $approve > $reject => 'approved',
            $reject >= $required && $reject > $approve  => 'rejected',
            default                                     => 'pending',
        };
    }

    // أسباب الرفض بلا أسماء المصوّتين (لعرضها للطالب)
    public function rejectionReasons(): array
    {
        if ($this->status !== 'rejected' || ! $this->relationLoaded('votes')) {
            return [];
        }

        return $this->votes->where('vote', 'reject')->pluck('reason')->filter()->values()->all();
    }
}
