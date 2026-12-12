<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

// عضو لجنة مشاريع التخرج
class CommitteeMember extends Authenticatable
{
    use HasApiTokens, Notifiable;

    public const ROLES = ['chair', 'member'];

    protected $fillable = [
        'name',
        'email',
        'password',
        'employee_number',
        'phone',
        'academic_title',
        'department',
        'role',
        'is_active',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'password'  => 'hashed',
            'is_active' => 'boolean',
        ];
    }

    // ---------- العلاقات ----------

    // أصواته على الأفكار
    public function ideaVotes(): HasMany
    {
        return $this->hasMany(IdeaVote::class);
    }

    // تقييماته في العرض النهائي
    public function presentationEvaluations(): HasMany
    {
        return $this->hasMany(PresentationEvaluation::class);
    }

    // ---------- دوال مساعدة ----------

    // يستطيع الدخول إذا كان الحساب مفعّلاً
    public function canLogin(): bool
    {
        return $this->is_active;
    }

    public function isChair(): bool
    {
        return $this->role === 'chair';
    }

    public function roleLabel(): string
    {
        return ['chair' => 'رئيس اللجنة', 'member' => 'عضو لجنة'][$this->role] ?? $this->role;
    }

    // اللقب بالعربي (نفس قائمة المشرفين في config/staff.php)
    public function academicTitleLabel(): string
    {
        return config('staff.academic_titles')[$this->academic_title] ?? $this->academic_title;
    }
}
