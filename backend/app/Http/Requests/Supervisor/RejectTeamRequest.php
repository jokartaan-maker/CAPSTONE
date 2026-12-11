<?php

namespace App\Http\Requests\Supervisor;

use Illuminate\Foundation\Http\FormRequest;

// رفض فريق: سبب الرفض إلزامي
class RejectTeamRequest extends FormRequest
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
            'reason' => ['required', 'string', 'min:10', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'reason.required' => 'سبب الرفض مطلوب',
            'reason.min'      => 'سبب الرفض قصير جداً، اكتب 10 أحرف على الأقل',
            'reason.max'      => 'سبب الرفض يجب ألا يزيد عن 1000 حرف',
        ];
    }
}
