<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// الطالب كما تراه الإدارة
// teamMemberships تُحمَّل مفلترة على الفصل الحالي فقط (من الـ Controller)
class StudentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $membership = $this->relationLoaded('teamMemberships') ? $this->teamMemberships->first() : null;

        return [
            'id'                => $this->id,
            'name'              => $this->name,
            'email'             => $this->email,
            'university_number' => $this->university_number,
            'phone'             => $this->phone,
            'major'             => $this->major,
            'study_year'        => $this->study_year,
            'skills'            => $this->skills ?? [],
            'is_active'         => $this->is_active,
            // فريقه في الفصل الحالي
            'team'              => $membership ? [
                'id'           => $membership->team->id,
                'name'         => $membership->team->name,
                'role'         => $membership->role,
                'role_label'   => $membership->roleLabel(),
                'status_label' => $membership->team->statusLabel(),
            ] : null,
            'registered_at'     => $this->created_at?->toDateTimeString(),
        ];
    }
}
