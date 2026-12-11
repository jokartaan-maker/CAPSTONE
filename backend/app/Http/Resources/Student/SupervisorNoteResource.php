<?php

namespace App\Http\Resources\Student;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// ملاحظة المشرف. يحتاج تحميلاً مسبقاً: supervisor و submission.deadline و task و resolvedByStudent و resolvedBySupervisor
// الردود تُعرض فقط إذا حُمّلت علاقة replies (صفحة التفاصيل)
class SupervisorNoteResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'             => $this->id,
            'title'          => $this->title,
            'body'           => $this->body,
            'priority'       => $this->priority,                 // normal / important / urgent
            'priority_label' => $this->priorityLabel(),
            'status'         => $this->status,                   // open / resolved
            'status_label'   => $this->statusLabel(),
            'supervisor'     => $this->supervisor?->name,

            // بماذا ترتبط الملاحظة؟
            'related'        => $this->related(),

            'resolved_at'    => $this->resolved_at?->toDateTimeString(),
            'resolved_by'    => $this->resolvedBySupervisor?->name ?? $this->resolvedByStudent?->name,

            'replies_count'  => $this->replies_count ?? $this->whenLoaded('replies', fn () => $this->replies->count()),
            'replies'        => NoteReplyResource::collection($this->whenLoaded('replies')),
            'created_at'     => $this->created_at?->toDateTimeString(),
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
            return [
                'type'  => 'task',
                'id'    => $this->task->id,
                'label' => 'مهمة: ' . $this->task->title,
            ];
        }

        return null;   // ملاحظة عامة للفريق
    }
}
