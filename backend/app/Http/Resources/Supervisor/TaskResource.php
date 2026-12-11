<?php

namespace App\Http\Resources\Supervisor;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// المهمة كما يراها المشرف. يحتاج: assignee و creatorStudent و creatorSupervisor
class TaskResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $mine = $this->created_by_supervisor_id !== null
            && $this->created_by_supervisor_id === $request->user()?->id;

        return [
            'id'             => $this->id,
            'title'          => $this->title,
            'description'    => $this->description,
            'status'         => $this->status,
            'status_label'   => $this->statusLabel(),
            'priority'       => $this->priority,
            'priority_label' => $this->priorityLabel(),
            'due_date'       => $this->due_date?->toDateString(),
            'is_overdue'     => $this->isOverdue(),
            'completed_at'   => $this->completed_at?->toDateTimeString(),
            'assignee'       => $this->assignee ? ['id' => $this->assignee->id, 'name' => $this->assignee->name] : null,
            'created_by'     => $this->creatorSupervisor
                ? ['type' => 'supervisor', 'label' => 'المشرف', 'name' => $this->creatorSupervisor->name]
                : ($this->creatorStudent ? ['type' => 'student', 'label' => 'قائد الفريق', 'name' => $this->creatorStudent->name] : null),
            'can_edit'       => $mine,                    // المشرف يعدّل ويحذف مهامه فقط
            'created_at'     => $this->created_at?->toDateString(),
        ];
    }
}
