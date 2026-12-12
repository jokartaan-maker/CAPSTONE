<?php

namespace App\Http\Resources\Committee;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// الفكرة في قائمة اللجنة (مختصرة + ملخص الأصوات)
// تحتاج تحميل: proposedBy, supervisor, votes
class IdeaListResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $myVote = $this->votes->firstWhere('committee_member_id', $request->user()->id);

        return [
            'id'           => $this->id,
            'code'         => $this->code,
            'title'        => $this->title,
            'field'        => $this->field,
            'status'       => $this->status,
            'status_label' => $this->statusLabel(),
            'proposed_by'  => $this->proposedBy?->name,                 // null = فكرة من بنك الأفكار
            'supervisor'   => $this->supervisor?->name,
            'votes'        => [
                'approve'  => $this->votes->where('vote', 'approve')->count(),
                'reject'   => $this->votes->where('vote', 'reject')->count(),
                'required' => (int) config('committee.votes_required'),
            ],
            'my_vote'      => $myVote?->vote,                           // approve / reject / null
            'created_at'   => $this->created_at?->toDateString(),
            'reviewed_at'  => $this->reviewed_at?->toDateTimeString(),
        ];
    }
}
