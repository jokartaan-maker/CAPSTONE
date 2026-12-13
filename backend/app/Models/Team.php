<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Team extends Model
{
    protected $fillable = [
        'name',
        'idea_id',
        'supervisor_id',
        'academic_term_id',
        'capacity',
        'status',
        'rejection_reason',
        'reviewed_at',
        'grades_finalized_at',
        'grades_finalized_by',
    ];

    // أقل عدد أعضاء ليعتمد المشرف الفريق
    public const MIN_MEMBERS_TO_APPROVE = 2;

    protected function casts(): array
    {
        return [
            'capacity'            => 'integer',
            'reviewed_at'         => 'datetime',
            'grades_finalized_at' => 'datetime',
        ];
    }

    // ---------- العلاقات ----------

    public function idea(): BelongsTo
    {
        return $this->belongsTo(Idea::class);
    }

    public function supervisor(): BelongsTo
    {
        return $this->belongsTo(Supervisor::class);
    }

    public function academicTerm(): BelongsTo
    {
        return $this->belongsTo(AcademicTerm::class);
    }

    // عضويات الفريق (القائد أولاً ثم حسب تاريخ الانضمام)
    public function members(): HasMany
    {
        return $this->hasMany(TeamMember::class)->orderByRaw("role = 'leader' desc")->orderBy('joined_at');
    }

    // أعضاء غير مسجّلين بالمنصة (حسب تاريخ الإضافة)
    public function externalMembers(): HasMany
    {
        return $this->hasMany(TeamExternalMember::class)->orderBy('created_at')->orderBy('id');
    }

    public function joinRequests(): HasMany
    {
        return $this->hasMany(JoinRequest::class);
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    public function submissions(): HasMany
    {
        return $this->hasMany(Submission::class);
    }

    public function supervisorNotes(): HasMany
    {
        return $this->hasMany(SupervisorNote::class);
    }

    // تقييمات اللجنة للعرض النهائي
    public function presentationEvaluations(): HasMany
    {
        return $this->hasMany(PresentationEvaluation::class);
    }

    // العلامات النهائية المعتمدة
    public function finalGrades(): HasMany
    {
        return $this->hasMany(FinalGrade::class);
    }

    // رئيس اللجنة الذي اعتمد العلامات
    public function gradesFinalizedBy(): BelongsTo
    {
        return $this->belongsTo(CommitteeMember::class, 'grades_finalized_by');
    }

    public function leader(): HasOne
    {
        return $this->hasOne(TeamMember::class)->where('role', 'leader');
    }

    // ---------- Scopes ----------

    public function scopeInCurrentTerm(Builder $query): Builder
    {
        return $query->whereHas('academicTerm', fn (Builder $q) => $q->where('is_current', true));
    }

    // الفرق التي فيها مكان شاغر / الممتلئة (العدّ داخل قاعدة البيانات: المسجّلون + غير المسجّلين)
    private const SEATS_SQL = '((select count(*) from team_members where team_members.team_id = teams.id)'
        . ' + (select count(*) from team_external_members where team_external_members.team_id = teams.id))';

    public function scopeOpen(Builder $query): Builder
    {
        return $query->whereRaw(self::SEATS_SQL . ' < teams.capacity');
    }

    public function scopeFull(Builder $query): Builder
    {
        return $query->whereRaw(self::SEATS_SQL . ' >= teams.capacity');
    }

    // ---------- دوال مساعدة ----------

    // عدد المقاعد المشغولة باستعلام جديد (للفحوصات قبل الحفظ، داخل الـ transaction)
    public function countMembers(): int
    {
        return $this->members()->count() + $this->externalMembers()->count();
    }

    // عدد المقاعد المشغولة للعرض: يستخدم withCount أو العلاقات المحمّلة إن وُجدت، فلا استعلام إضافي
    public function occupiedSeats(): int
    {
        return $this->registeredCount() + $this->externalCount();
    }

    public function registeredCount(): int
    {
        if (array_key_exists('members_count', $this->attributes)) {
            return (int) $this->attributes['members_count'];
        }

        return $this->relationLoaded('members') ? $this->members->count() : $this->members()->count();
    }

    public function externalCount(): int
    {
        if (array_key_exists('external_members_count', $this->attributes)) {
            return (int) $this->attributes['external_members_count'];
        }

        return $this->relationLoaded('externalMembers') ? $this->externalMembers->count() : $this->externalMembers()->count();
    }

    public function isFull(): bool
    {
        return $this->countMembers() >= $this->capacity;
    }

    public function freeSeats(): int
    {
        return max(0, $this->capacity - $this->countMembers());
    }

    // نسبة الإنجاز: المهام المنجزة ÷ كل المهام (0 إذا لا توجد مهام)
    public function progress(): int
    {
        $total = $this->tasks()->count();

        return $total === 0 ? 0 : (int) round($this->tasks()->where('status', 'done')->count() * 100 / $total);
    }

    // هل اعتمد رئيس اللجنة العلامات النهائية؟
    public function isFinalized(): bool
    {
        return $this->grades_finalized_at !== null;
    }

    // حالة المراجعة بالعربي
    public function statusLabel(): string
    {
        return [
            'forming'  => 'قيد مراجعة المشرف',
            'active'   => 'معتمد',
            'rejected' => 'مرفوض',
            'closed'   => 'مغلق',
        ][$this->status] ?? $this->status;
    }

    // حالة الفريق كما يراها طالب معيّن: your_team / full / open
    // تعتمد على members المحمّلة مسبقاً (وعدد غير المسجّلين)
    public function statusFor(?Student $student): string
    {
        if ($student && $this->members->contains('student_id', $student->id)) {
            return 'your_team';
        }

        return $this->occupiedSeats() >= $this->capacity ? 'full' : 'open';
    }
}
