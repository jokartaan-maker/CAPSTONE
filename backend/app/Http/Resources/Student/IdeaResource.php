<?php

namespace App\Http\Resources\Student;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// شكل الفكرة في الـ JSON، مطابق لنوع Idea في frontend/src/types/api.ts
class IdeaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'               => $this->id,
            'code'             => $this->code,
            'title'            => $this->title,
            'field'            => $this->field,
            'status'           => $this->status,
            'status_label'     => $this->statusLabel(),
            // أسباب الرفض من أصوات اللجنة (بدون أسماء المصوّتين)، تظهر في "أفكاري المقترحة"
            'rejection_reasons' => $this->rejectionReasons(),
            'supervisor'       => $this->supervisor?->name,
            'supervisor_email' => $this->supervisor?->email,
            'supervisor_title' => $this->supervisor
                ? $this->supervisor->academicTitleLabel() . ' — ' . $this->supervisor->specialization
                : null,
            'tags'             => $this->tags ?? [],
            // فريق واحد كحد أقصى لكل فكرة، والواجهة تتوقع مصفوفة
            'teams'            => $this->relationLoaded('team') && $this->team
                ? [[
                    'id'       => $this->team->id,
                    'name'     => $this->team->name,
                    'status'   => $this->team->statusFor($request->user()),
                    'members'  => $this->team->members->count(),
                    'capacity' => $this->team->capacity,
                ]]
                : [],
            'description'      => $this->description,
            'problem'          => $this->problem,
            'features'         => $this->features ?? [],
            'requirements'     => $this->requirements ?? [],
            'tech_stack'       => $this->tech_stack ?? [],
            'approved_at'      => $this->approved_at?->toDateString(),
            'approved_by'      => $this->status === 'approved' ? 'اللجنة العلمية' : null,
            'academic_term'    => $this->academicTerm?->name,
            'is_mine'          => $this->proposed_by_student_id !== null
                && $this->proposed_by_student_id === $request->user()?->id,
        ];
    }
}
