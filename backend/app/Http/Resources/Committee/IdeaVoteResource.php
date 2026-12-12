<?php

namespace App\Http\Resources\Committee;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// صوت عضو لجنة كما يراه أعضاء اللجنة (بالاسم)
class IdeaVoteResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'member'     => [
                'id'         => $this->member->id,
                'name'       => $this->member->name,
                'role_label' => $this->member->roleLabel(),
            ],
            'vote'       => $this->vote,
            'vote_label' => $this->voteLabel(),
            'reason'     => $this->reason,
            'is_mine'    => $this->committee_member_id === $request->user()->id,
            'voted_at'   => $this->updated_at?->toDateTimeString(),   // آخر تعديل للصوت
        ];
    }
}
