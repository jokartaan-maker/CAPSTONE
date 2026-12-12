<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// صوت عضو لجنة على فكرة مقترحة
class IdeaVote extends Model
{
    public const VOTES = ['approve', 'reject'];

    protected $fillable = [
        'idea_id',
        'committee_member_id',
        'vote',
        'reason',
    ];

    public function idea(): BelongsTo
    {
        return $this->belongsTo(Idea::class);
    }

    public function member(): BelongsTo
    {
        return $this->belongsTo(CommitteeMember::class, 'committee_member_id');
    }

    public function voteLabel(): string
    {
        return ['approve' => 'موافق', 'reject' => 'رافض'][$this->vote] ?? $this->vote;
    }
}
