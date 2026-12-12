<?php

namespace App\Http\Resources\Committee;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// بيانات عضو اللجنة كما يراها هو (بدون كلمة المرور)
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
            'is_chair'             => $this->isChair(),
            'is_active'            => $this->is_active,
        ];
    }
}
