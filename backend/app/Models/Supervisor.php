<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Supervisor extends Authenticatable
{
    use HasApiTokens, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'employee_number',
        'password',
        'phone',
        'academic_title',
        'department',
        'specialization',
        'research_interests',
        'max_teams',
        'registration_status',
        'rejection_reason',
        'reviewed_at',
        'is_active',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'password'           => 'hashed',
            'research_interests' => 'array',
            'max_teams'          => 'integer',
            'is_active'          => 'boolean',
            'email_verified_at'  => 'datetime',
            'reviewed_at'        => 'datetime',
        ];
    }

    // اللقب بالعربي: professor => أستاذ
    public function academicTitleLabel(): string
    {
        return config('staff.academic_titles')[$this->academic_title] ?? $this->academic_title;
    }

    // حالة التسجيل بالعربي
    public function registrationStatusLabel(): string
    {
        return [
            'pending'  => 'بانتظار موافقة الإدارة',
            'approved' => 'مقبول',
            'rejected' => 'مرفوض',
        ][$this->registration_status] ?? $this->registration_status;
    }

    // هل يستطيع الدخول؟ (مقبول ومفعّل)
    public function canLogin(): bool
    {
        return $this->registration_status === 'approved' && $this->is_active;
    }

    public function ideas(): HasMany
    {
        return $this->hasMany(Idea::class);
    }

    public function teams(): HasMany
    {
        return $this->hasMany(Team::class);
    }

    // عدد فرق المشرف في فصل معيّن (للتحقق من max_teams)
    public function teamsCountInTerm(int $termId): int
    {
        return $this->teams()->where('academic_term_id', $termId)->count();
    }
}
