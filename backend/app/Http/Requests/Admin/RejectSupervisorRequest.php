<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class RejectSupervisorRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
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
            'reason.min'      => 'سبب الرفض يجب أن يكون 10 أحرف على الأقل',
            'reason.max'      => 'سبب الرفض طويل جداً (1000 حرف كحد أقصى)',
        ];
    }
}
