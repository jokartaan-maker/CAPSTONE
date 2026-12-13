<?php

namespace App\Http\Resources\Supervisor;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// فريق في قائمة "فرقي" عند المشرف
// يحتاج: with(idea, leader.student) و withCount(members, tasks, done_tasks, open_notes)
class TeamListResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'               => $this->id,
            'name'             => $this->name,
            'status'           => $this->status,                 // forming / active / rejected / closed
            'status_label'     => $this->statusLabel(),
            'members'          => $this->occupiedSeats(),       // المسجّلون + غير المسجّلين
            'external_members' => $this->externalCount(),
            'capacity'         => $this->capacity,
            'leader'           => $this->leader?->student?->name,
            'idea'             => [
                'id'    => $this->idea->id,
                'code'  => $this->idea->code,
                'title' => $this->idea->title,
                'field' => $this->idea->field,
            ],
            'progress'         => $this->tasks_count === 0 ? 0 : (int) round($this->done_tasks_count * 100 / $this->tasks_count),
            'open_notes'       => $this->open_notes_count,
            'can_approve'      => $this->status !== 'active' && $this->occupiedSeats() >= \App\Models\Team::MIN_MEMBERS_TO_APPROVE,
            'created_at'       => $this->created_at?->toDateString(),
        ];
    }
}
