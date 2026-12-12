<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// المشرف كما تراه الإدارة: كل البيانات + قرار التسجيل + عبء الإشراف
class SupervisorResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                        => $this->id,
            'name'                      => $this->name,
            'email'                     => $this->email,
            'employee_number'           => $this->employee_number,
            'phone'                     => $this->phone,
            'academic_title'            => $this->academic_title,
            'academic_title_label'      => $this->academicTitleLabel(),
            'department'                => $this->department,
            'specialization'            => $this->specialization,
            'research_interests'        => $this->research_interests ?? [],
            'max_teams'                 => $this->max_teams,
            // عدد فرقه في الفصل الحالي (عند تحميله بـ withCount)
            'current_teams'             => isset($this->current_teams_count) ? (int) $this->current_teams_count : null,
            'registration_status'       => $this->registration_status,
            'registration_status_label' => $this->registrationStatusLabel(),
            'rejection_reason'          => $this->rejection_reason,
            'reviewed_at'               => $this->reviewed_at?->toDateTimeString(),
            'is_active'                 => $this->is_active,
            'registered_at'             => $this->created_at?->toDateTimeString(),
        ];
    }
}
