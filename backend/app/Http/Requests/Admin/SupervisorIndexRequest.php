<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SupervisorIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'registration_status' => ['nullable', Rule::in(['pending', 'approved', 'rejected'])],
            'is_active'           => ['nullable', 'boolean'],
            'department'          => ['nullable', 'string', 'max:100'],
            'search'              => ['nullable', 'string', 'max:100'],   // الاسم أو البريد أو الرقم الوظيفي
        ];
    }

    public function messages(): array
    {
        return [
            'registration_status.in' => 'حالة التسجيل يجب أن تكون pending أو approved أو rejected',
            'is_active.boolean'      => 'قيمة is_active يجب أن تكون 1 أو 0',
            'search.max'             => 'نص البحث طويل جداً',
        ];
    }
}
