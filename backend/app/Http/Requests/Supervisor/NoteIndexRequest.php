<?php

namespace App\Http\Requests\Supervisor;

use App\Models\SupervisorNote;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class NoteIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'team_id'  => ['nullable', 'integer'],
            'status'   => ['nullable', Rule::in(['open', 'resolved'])],
            'priority' => ['nullable', Rule::in(SupervisorNote::PRIORITIES)],
        ];
    }

    public function messages(): array
    {
        return [
            'team_id.integer' => 'رقم الفريق غير صالح',
            'status.in'       => 'الحالة يجب أن تكون open أو resolved',
            'priority.in'     => 'الأولوية يجب أن تكون normal أو important أو urgent',
        ];
    }
}
