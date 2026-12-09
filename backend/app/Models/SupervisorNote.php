<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SupervisorNote extends Model
{
    public const PRIORITIES = ['normal', 'important', 'urgent'];

    protected $fillable = [
        'team_id',
        'supervisor_id',
        'title',
        'body',
        'priority',
        'submission_id',
        'task_id',
        'status',
        'resolved_at',
        'resolved_by_student_id',
        'resolved_by_supervisor_id',
    ];

    protected function casts(): array
    {
        return [
            'resolved_at' => 'datetime',
        ];
    }

    // ---------- العلاقات ----------

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    public function supervisor(): BelongsTo
    {
        return $this->belongsTo(Supervisor::class);
    }

    public function submission(): BelongsTo
    {
        return $this->belongsTo(Submission::class);
    }

    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class);
    }

    public function resolvedByStudent(): BelongsTo
    {
        return $this->belongsTo(Student::class, 'resolved_by_student_id');
    }

    public function resolvedBySupervisor(): BelongsTo
    {
        return $this->belongsTo(Supervisor::class, 'resolved_by_supervisor_id');
    }

    // الردود بترتيب زمني (الأقدم أولاً، كالمحادثة)
    public function replies(): HasMany
    {
        return $this->hasMany(NoteReply::class)->orderBy('created_at')->orderBy('id');
    }

    // ---------- Scopes ----------

    public function scopeOpen(Builder $query): Builder
    {
        return $query->where('status', 'open');
    }

    // الترتيب: المفتوحة أولاً، ثم العاجلة فالمهمة فالعادية، ثم الأحدث
    public function scopeOrdered(Builder $query): Builder
    {
        return $query
            ->orderByRaw("status = 'resolved'")
            ->orderByRaw("case priority when 'urgent' then 1 when 'important' then 2 else 3 end")
            ->latest('id');
    }

    // ---------- دوال مساعدة ----------

    public function isOpen(): bool
    {
        return $this->status === 'open';
    }

    public function priorityLabel(): string
    {
        return ['normal' => 'عادية', 'important' => 'مهمة', 'urgent' => 'عاجلة'][$this->priority] ?? $this->priority;
    }

    public function statusLabel(): string
    {
        return $this->isOpen() ? 'مفتوحة' : 'مُعالَجة';
    }
}
