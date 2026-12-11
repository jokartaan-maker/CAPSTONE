<?php

namespace App\Http\Requests\Supervisor;

use Illuminate\Foundation\Http\FormRequest;

// إعادة تسليم للتعديل: السبب إلزامي
class ReturnSubmissionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->reason)) {
            $this->merge(['reason' => trim($this->reason)]);
        }
    }

    public function rules(): array
    {
        return [
            'reason' => ['required', 'string', 'min:10', 'max:2000'],
        ];
    }

    public function messages(): array
    {
        return [
            'reason.required' => 'سبب الإعادة مطلوب، اكتب ما يجب تعديله',
            'reason.min'      => 'السبب قصير جداً، اكتب 10 أحرف على الأقل',
            'reason.max'      => 'السبب يجب ألا يزيد عن 2000 حرف',
        ];
    }
}
