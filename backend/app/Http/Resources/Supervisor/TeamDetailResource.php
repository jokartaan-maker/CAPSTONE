<?php

namespace App\Http\Resources\Supervisor;

use App\Models\Team;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// تفاصيل فريق كما يراها مشرفه
// الـ Controller يمرر: progress و deadlines و notes (محسوبة مسبقاً)
class TeamDetailResource extends JsonResource
{
    public array $extra = [];

    public function toArray(Request $request): array
    {
        $membersCount = $this->occupiedSeats();      // المسجّلون + غير المسجّلين

        return [
            'id'               => $this->id,
            'name'             => $this->name,
            'status'           => $this->status,
            'status_label'     => $this->statusLabel(),
            'rejection_reason' => $this->rejection_reason,
            'reviewed_at'      => $this->reviewed_at?->toDateTimeString(),
            'can_approve'      => $this->status !== 'active' && $membersCount >= Team::MIN_MEMBERS_TO_APPROVE,
            'can_reject'       => $this->status !== 'rejected',
            'members_count'    => $membersCount,
            'external_count'   => $this->externalCount(),
            'capacity'         => $this->capacity,
            'academic_term'    => $this->academicTerm?->name,
            'created_at'       => $this->created_at?->toDateString(),

            'idea'             => [
                'id'          => $this->idea->id,
                'code'        => $this->idea->code,
                'title'       => $this->idea->title,
                'field'       => $this->idea->field,
                'description' => $this->idea->description,
                'problem'     => $this->idea->problem,
                'features'    => $this->idea->features ?? [],
                'tech_stack'  => $this->idea->tech_stack ?? [],
            ],

            'members'          => $this->members->map(fn ($member) => [
                'id'         => $member->student->id,
                'name'       => $member->student->name,
                'email'      => $member->student->email,
                'major'      => $member->student->major,
                'study_year' => $member->student->study_year,
                'skills'     => $member->student->skills ?? [],
                'role'       => $member->role,
                'role_label' => $member->roleLabel(),
                'joined_at'  => $member->joined_at?->toDateString(),
            ])->values(),

            // أعضاء غير مسجّلين بالمنصة بعد
            'external_members' => $this->externalMembers->map(fn ($member) => $member->toApi() + [
                'label' => 'غير مسجّل بالمنصة',
            ])->values(),

            'progress'         => $this->extra['progress'] ?? null,
            'deadlines'        => $this->extra['deadlines'] ?? [],
            'notes'            => $this->extra['notes'] ?? null,
        ];
    }
}
