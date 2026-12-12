<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// عضو اللجنة كما تراه الإدارة (مع نشاطه إذا حُمّلت الأعداد)
class CommitteeMemberResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                   => $this->id,
            'name'                 => $this->name,
            'email'                => $this->email,
            'employee_number'      => $this->employee_number,
            'phone'                => $this->phone,
            'academic_title'       => $this->academic_title,
            'academic_title_label' => $this->academicTitleLabel(),
            'department'           => $this->department,
            'role'                 => $this->role,
            'role_label'           => $this->roleLabel(),
            'is_active'            => $this->is_active,
            'activity'             => [
                'idea_votes'  => (int) ($this->idea_votes_count ?? 0),
                'evaluations' => (int) ($this->presentation_evaluations_count ?? 0),
            ],
            'created_at'           => $this->created_at?->toDateTimeString(),
        ];
    }
}
