<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// عضو في الفريق ليس له حساب في المنصة بعد
class TeamExternalMember extends Model
{
    protected $fillable = [
        'team_id',
        'academic_term_id',
        'added_by',
        'name',
        'email',
    ];

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    public function addedBy(): BelongsTo
    {
        return $this->belongsTo(Student::class, 'added_by');
    }

    // الشكل الذي تعرضه الواجهة
    public function toApi(): array
    {
        return [
            'id'       => $this->id,
            'name'     => $this->name,
            'email'    => $this->email,
            'added_at' => $this->created_at?->toDateString(),
        ];
    }
}
