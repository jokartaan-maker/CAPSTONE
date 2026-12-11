<?php

namespace App\Http\Resources\Student;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// رد على ملاحظة. يحتاج تحميلاً مسبقاً: student و supervisor
class NoteReplyResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $bySupervisor = $this->supervisor_id !== null;

        return [
            'id'         => $this->id,
            'body'       => $this->body,
            'author'     => [
                'type'  => $bySupervisor ? 'supervisor' : 'student',
                'label' => $bySupervisor ? 'المشرف' : 'طالب',
                'name'  => $bySupervisor ? $this->supervisor?->name : $this->student?->name,
            ],
            'is_mine'    => ! $bySupervisor && $this->student_id === $request->user()?->id,
            'created_at' => $this->created_at?->toDateTimeString(),
        ];
    }
}
