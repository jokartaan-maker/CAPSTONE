<?php

namespace App\Http\Requests\Admin;

use App\Models\CommitteeMember;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CommitteeIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'role'      => ['nullable', Rule::in(CommitteeMember::ROLES)],
            'is_active' => ['nullable', 'boolean'],
            'search'    => ['nullable', 'string', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'role.in'           => 'الدور يجب أن يكون chair أو member',
            'is_active.boolean' => 'قيمة is_active يجب أن تكون 1 أو 0',
            'search.max'        => 'نص البحث طويل جداً',
        ];
    }
}
