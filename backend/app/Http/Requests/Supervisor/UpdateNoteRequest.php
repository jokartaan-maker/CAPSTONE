<?php

namespace App\Http\Requests\Supervisor;

use App\Models\SupervisorNote;
use Illuminate\Validation\Rule;

// تعديل ملاحظة: كل الحقول اختيارية، يُعدَّل ما يُرسل فقط
class UpdateNoteRequest extends StoreNoteRequest
{
    public function rules(): array
    {
        return [
            'title'         => ['sometimes', 'required', 'string', 'min:3', 'max:150'],
            'body'          => ['sometimes', 'required', 'string', 'min:5', 'max:3000'],
            'priority'      => ['sometimes', 'required', Rule::in(SupervisorNote::PRIORITIES)],
            'submission_id' => ['sometimes', 'nullable', 'integer', 'prohibits:task_id'],
            'task_id'       => ['sometimes', 'nullable', 'integer', 'prohibits:submission_id'],
        ];
    }
}
