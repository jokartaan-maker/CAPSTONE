<?php

namespace App\Http\Resources\Supervisor;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// ملاحظة كما يراها المشرف
// يحتاج: team و submission.deadline و task و resolvedByStudent و resolvedBySupervisor
// والردود تُعرض فقط إذا حُمّلت (صفحة التفاصيل)
class NoteResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $repliesCount = $this->replies_count ?? ($this->relationLoaded('replies') ? $this->replies->count() : 0);

        return [
            'id'             => $this->id,
            'team'           => ['id' => $this->team->id, 'name' => $this->team->name],
            'title'          => $this->title,
            'body'           => $this->body,
            'priority'       => $this->priority,
            'priority_label' => $this->priorityLabel(),
            'status'         => $this->status,
            'status_label'   => $this->statusLabel(),
            'related'        => $this->related(),
            'resolved_at'    => $this->resolved_at?->toDateTimeString(),
            'resolved_by'    => $this->resolvedBySupervisor
                ? ['type' => 'supervisor', 'name' => $this->resolvedBySupervisor->name]
                : ($this->resolvedByStudent ? ['type' => 'student', 'name' => $this->resolvedByStudent->name] : null),
            'replies_count'  => $repliesCount,
            'can_delete'     => $repliesCount === 0,          // الحذف فقط قبل أي رد
            'replies'        => NoteReplyResource::collection($this->whenLoaded('replies')),
            'created_at'     => $this->created_at?->toDateTimeString(),
            'updated_at'     => $this->updated_at?->toDateTimeString(),
        ];
    }

    private function related(): ?array
    {
        if ($this->submission) {
            return [
                'type'  => 'submission',
                'id'    => $this->submission->id,
                'label' => 'تسليم: ' . ($this->submission->deadline?->title ?? '') . ' (الإصدار ' . $this->submission->version . ')',
            ];
        }

        if ($this->task) {
            return ['type' => 'task', 'id' => $this->task->id, 'label' => 'مهمة: ' . $this->task->title];
        }

        return null;
    }
}
