<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class NotificationIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'limit'  => ['nullable', 'integer', 'min:1', 'max:100'],
            'unread' => ['nullable', 'boolean'],                      // غير المقروءة فقط
        ];
    }

    public function messages(): array
    {
        return [
            'limit.integer'  => 'قيمة limit يجب أن تكون رقماً',
            'limit.min'      => 'قيمة limit لا تقل عن 1',
            'limit.max'      => 'قيمة limit لا تزيد عن 100',
            'unread.boolean' => 'قيمة unread يجب أن تكون 1 أو 0',
        ];
    }
}
