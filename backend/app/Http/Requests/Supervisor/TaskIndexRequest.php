<?php

namespace App\Http\Requests\Supervisor;

use App\Models\Task;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TaskIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status'   => ['nullable', Rule::in(Task::STATUSES)],
            // none = بلا مسؤول، أو رقم عضو
            'assignee' => ['nullable', 'string', 'regex:/^(none|\d+)$/'],
            // mine = المهام التي أنشأتها أنا (المشرف)
            'created'  => ['nullable', Rule::in(['mine', 'team'])],
        ];
    }

    public function messages(): array
    {
        return [
            'status.in'      => 'الحالة يجب أن تكون todo أو in_progress أو done',
            'assignee.regex' => 'قيمة assignee يجب أن تكون none أو رقم عضو',
            'created.in'     => 'قيمة created يجب أن تكون mine أو team',
        ];
    }
}
