<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// الفصل الدراسي كما تراه الإدارة (مع أعداد البيانات إذا حُمّلت)
class AcademicTermResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $ideas     = (int) ($this->ideas_count ?? 0);
        $teams     = (int) ($this->teams_count ?? 0);
        $deadlines = (int) ($this->deadlines_count ?? 0);

        return [
            'id'             => $this->id,
            'name'           => $this->name,
            'academic_year'  => $this->academic_year,
            'semester'       => $this->semester,
            'semester_label' => $this->semesterLabel(),
            'start_date'     => $this->start_date?->toDateString(),
            'end_date'       => $this->end_date?->toDateString(),
            'is_current'     => $this->is_current,
            'counts'         => ['ideas' => $ideas, 'teams' => $teams, 'deadlines' => $deadlines],
            // يُحذف فقط إذا لم يكن الحالي ولا بيانات فيه
            'can_delete'     => ! $this->is_current && $ideas + $teams + $deadlines === 0,
        ];
    }
}
