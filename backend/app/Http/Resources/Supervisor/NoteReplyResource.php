<?php

namespace App\Http\Resources\Supervisor;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// رد في محادثة الملاحظة كما يراه المشرف. يحتاج: student و supervisor
// (منفصل عن Resource الطالب لأن is_mine هنا تعني: رد المشرف الحالي)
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
            'is_mine'    => $bySupervisor && $this->supervisor_id === $request->user()?->id,
            'created_at' => $this->created_at?->toDateTimeString(),
        ];
    }
}
