<?php

namespace App\Http\Requests\Supervisor;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SubmissionIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status'      => ['nullable', Rule::in(['pending', 'graded', 'returned'])],
            'team_id'     => ['nullable', 'integer'],
            'deadline_id' => ['nullable', 'integer'],
        ];
    }

    public function messages(): array
    {
        return [
            'status.in'           => 'الحالة يجب أن تكون pending أو graded أو returned',
            'team_id.integer'     => 'رقم الفريق غير صالح',
            'deadline_id.integer' => 'رقم المرحلة غير صالح',
        ];
    }
}
