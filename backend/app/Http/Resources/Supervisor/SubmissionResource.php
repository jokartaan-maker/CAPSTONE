<?php

namespace App\Http\Resources\Supervisor;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// تسليم كما يراه المشرف. يحتاج تحميلاً مسبقاً: team و deadline و uploader
class SubmissionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'            => $this->id,
            'team'          => ['id' => $this->team->id, 'name' => $this->team->name],
            'deadline'      => [
                'id'        => $this->deadline->id,
                'title'     => $this->deadline->title,
                'due_at'    => $this->deadline->due_at->toDateTimeString(),
                'max_score' => $this->deadline->max_score,
            ],
            'version'       => $this->version,
            'original_name' => $this->original_name,
            'size_label'    => $this->readableSize(),
            'notes'         => $this->notes,                       // ملاحظة الطالب مع الرفع
            'is_late'       => $this->is_late,
            'submitted_at'  => $this->submitted_at?->toDateTimeString(),
            'uploaded_by'   => $this->uploader?->name,

            'status'        => $this->reviewStatus(),             // pending / graded / returned
            'status_label'  => $this->reviewStatusLabel(),
            'grade'         => $this->grade,
            'feedback'      => $this->feedback,
            'graded_at'     => $this->graded_at?->toDateTimeString(),
            'return_reason' => $this->return_reason,
            'returned_at'   => $this->returned_at?->toDateTimeString(),

            'download_url'  => url("/api/supervisor/submissions/{$this->id}/download"),
        ];
    }
}
