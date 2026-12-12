<?php

namespace App\Http\Resources\Committee;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// مرحلة التسليم كما تراها اللجنة
class DeadlineResource extends JsonResource
{
    // إحصائيات التسليم أو قائمة الفرق (يُمرَّران من الـ Controller)
    public array $extra = [];

    public function toArray(Request $request): array
    {
        return [
            'id'                => $this->id,
            'title'             => $this->title,
            'description'       => $this->description,
            'due_at'            => $this->due_at->toDateTimeString(),
            'is_past'           => $this->isPast(),
            'days_left'         => $this->isPast() ? 0 : (int) now()->diffInDays($this->due_at),
            'allow_late'        => $this->allow_late,
            'max_score'         => $this->max_score,
            'sort_order'        => $this->sort_order,
            'has_submissions'   => (bool) ($this->submissions_count ?? 0),
        ] + $this->extra;
    }
}
