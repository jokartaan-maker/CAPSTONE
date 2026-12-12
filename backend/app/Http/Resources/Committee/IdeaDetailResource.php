<?php

namespace App\Http\Resources\Committee;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// تفاصيل الفكرة للجنة: المحتوى كاملاً + الطالب + المشرف + الفريق + كل الأصوات
// تحتاج تحميل: proposedBy, supervisor, team, academicTerm, votes.member
class IdeaDetailResource extends JsonResource
{
    // عدد فرق المشرف في الفصل الحالي (يُمرَّر من الـ Controller)
    public ?int $supervisorTeams = null;

    public function toArray(Request $request): array
    {
        $myVote = $this->votes->firstWhere('committee_member_id', $request->user()->id);

        return [
            'id'            => $this->id,
            'code'          => $this->code,
            'title'         => $this->title,
            'field'         => $this->field,
            'status'        => $this->status,
            'status_label'  => $this->statusLabel(),
            'description'   => $this->description,
            'problem'       => $this->problem,
            'features'      => $this->features ?? [],
            'requirements'  => $this->requirements ?? [],
            'tech_stack'    => $this->tech_stack ?? [],
            'academic_term' => $this->academicTerm?->name,

            'proposed_by'   => $this->proposedBy ? [
                'id'                => $this->proposedBy->id,
                'name'              => $this->proposedBy->name,
                'university_number' => $this->proposedBy->university_number,
                'major'             => $this->proposedBy->major,
            ] : null,

            'supervisor'    => $this->supervisor ? [
                'id'             => $this->supervisor->id,
                'name'           => $this->supervisor->name,
                'academic_title' => $this->supervisor->academicTitleLabel(),
                'specialization' => $this->supervisor->specialization,
                'current_teams'  => $this->supervisorTeams,
                'max_teams'      => $this->supervisor->max_teams,
            ] : null,

            'team'          => $this->team ? ['id' => $this->team->id, 'name' => $this->team->name] : null,

            'votes_summary' => [
                'approve'  => $this->votes->where('vote', 'approve')->count(),
                'reject'   => $this->votes->where('vote', 'reject')->count(),
                'required' => (int) config('committee.votes_required'),
            ],
            'my_vote'       => $myVote ? ['vote' => $myVote->vote, 'reason' => $myVote->reason] : null,
            'votes'         => IdeaVoteResource::collection($this->votes),

            'created_at'    => $this->created_at?->toDateTimeString(),
            'approved_at'   => $this->approved_at?->toDateTimeString(),
            'reviewed_at'   => $this->reviewed_at?->toDateTimeString(),
        ];
    }
}
