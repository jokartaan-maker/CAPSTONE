<?php

namespace App\Http\Requests\Supervisor;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TeamIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status' => ['nullable', Rule::in(['forming', 'active', 'rejected', 'closed'])],
            'search' => ['nullable', 'string', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'status.in'  => 'الحالة يجب أن تكون forming أو active أو rejected أو closed',
            'search.max' => 'نص البحث طويل جداً',
        ];
    }
}
