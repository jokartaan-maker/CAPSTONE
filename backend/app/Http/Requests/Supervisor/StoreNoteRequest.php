<?php

namespace App\Http\Requests\Supervisor;

use App\Models\SupervisorNote;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

// كتابة ملاحظة لفريق. الربط اختياري: تسليم أو مهمة (واحد منهما فقط)
// أن التسليم/المهمة من نفس الفريق يُفحص في الـ Controller
class StoreNoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        foreach (['title', 'body'] as $field) {
            if (is_string($this->$field)) {
                $this->merge([$field => trim($this->$field)]);
            }
        }
    }

    public function rules(): array
    {
        return [
            'title'         => ['required', 'string', 'min:3', 'max:150'],
            'body'          => ['required', 'string', 'min:5', 'max:3000'],
            'priority'      => ['nullable', Rule::in(SupervisorNote::PRIORITIES)],
            'submission_id' => ['nullable', 'integer', 'prohibits:task_id'],
            'task_id'       => ['nullable', 'integer', 'prohibits:submission_id'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required'           => 'عنوان الملاحظة مطلوب',
            'title.min'                => 'العنوان قصير جداً',
            'title.max'                => 'العنوان يجب ألا يزيد عن 150 حرفاً',
            'body.required'            => 'نص الملاحظة مطلوب',
            'body.min'                 => 'نص الملاحظة قصير جداً',
            'body.max'                 => 'نص الملاحظة يجب ألا يزيد عن 3000 حرف',
            'priority.in'              => 'الأولوية يجب أن تكون normal أو important أو urgent',
            'submission_id.integer'    => 'رقم التسليم غير صالح',
            'submission_id.prohibits'  => 'اربط الملاحظة بتسليم أو بمهمة، وليس بالاثنين',
            'task_id.integer'          => 'رقم المهمة غير صالح',
            'task_id.prohibits'        => 'اربط الملاحظة بتسليم أو بمهمة، وليس بالاثنين',
        ];
    }
}
