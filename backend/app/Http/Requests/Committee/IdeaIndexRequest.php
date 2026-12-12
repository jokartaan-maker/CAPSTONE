<?php

namespace App\Http\Requests\Committee;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IdeaIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status'  => ['nullable', Rule::in(['pending', 'approved', 'rejected'])],
            'field'   => ['nullable', 'string', 'max:100'],
            'search'  => ['nullable', 'string', 'max:100'],
            // voted: صوّتُّ عليها / not_voted: لم أصوّت بعد
            'my_vote' => ['nullable', Rule::in(['voted', 'not_voted'])],
        ];
    }

    public function messages(): array
    {
        return [
            'status.in'  => 'الحالة يجب أن تكون pending أو approved أو rejected',
            'search.max' => 'نص البحث طويل جداً',
            'my_vote.in' => 'قيمة my_vote يجب أن تكون voted أو not_voted',
        ];
    }
}
