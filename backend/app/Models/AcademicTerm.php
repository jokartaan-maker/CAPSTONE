<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AcademicTerm extends Model
{
    // أنواع الفصول وأسماؤها بالعربي
    public const SEMESTERS = [
        'first'  => 'الفصل الأول',
        'second' => 'الفصل الثاني',
        'summer' => 'الفصل الصيفي',
    ];

    protected $fillable = [
        'name',
        'academic_year',
        'semester',
        'start_date',
        'end_date',
        'is_current',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'end_date'   => 'date',
            'is_current' => 'boolean',
        ];
    }

    // الفصل الدراسي الفعّال الآن (أو null إذا لم يُحدَّد)
    public static function current(): ?self
    {
        return static::where('is_current', true)->first();
    }

    // اسم الفصل من نوعه وسنته: second + 2026-2027 ← "الفصل الثاني 2026-2027"
    public static function buildName(string $semester, string $academicYear): string
    {
        return (self::SEMESTERS[$semester] ?? $semester) . ' ' . $academicYear;
    }

    // ---------- العلاقات ----------

    public function ideas(): HasMany
    {
        return $this->hasMany(Idea::class);
    }

    public function teams(): HasMany
    {
        return $this->hasMany(Team::class);
    }

    public function deadlines(): HasMany
    {
        return $this->hasMany(Deadline::class);
    }

    // ---------- دوال مساعدة ----------

    public function semesterLabel(): string
    {
        return self::SEMESTERS[$this->semester] ?? $this->semester;
    }
}
