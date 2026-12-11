<?php

namespace App\Http\Requests\Supervisor;

use Illuminate\Foundation\Http\FormRequest;

// تقييم تسليم: العلامة (≥ 0، والحد الأعلى يُفحص في الـ Controller حسب المرحلة) + ملاحظة إلزامية
class GradeSubmissionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->feedback)) {
            $this->merge(['feedback' => trim($this->feedback)]);
        }
    }

    public function rules(): array
    {
        return [
            'grade'    => ['required', 'numeric', 'min:0', 'decimal:0,2'],   // يقبل 16 و 17.5 و 17.25
            'feedback' => ['required', 'string', 'min:5', 'max:2000'],
        ];
    }

    public function messages(): array
    {
        return [
            'grade.required'   => 'العلامة مطلوبة',
            'grade.numeric'    => 'العلامة يجب أن تكون رقماً',
            'grade.min'        => 'العلامة يجب ألا تقل عن 0',
            'grade.decimal'    => 'العلامة تقبل منزلتين عشريتين كحد أقصى',
            'feedback.required' => 'الملاحظة مطلوبة، اكتب سبب العلامة',
            'feedback.min'      => 'الملاحظة قصيرة جداً',
            'feedback.max'      => 'الملاحظة يجب ألا تزيد عن 2000 حرف',
        ];
    }
}
