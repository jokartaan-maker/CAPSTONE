<?php

namespace App\Http\Requests\Supervisor;

use App\Models\Task;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

// المشرف ينشئ مهمة لفريق (رقم الفريق في الرابط: teams/{teamId}/tasks)
class StoreTaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'title'       => is_string($this->title) ? trim($this->title) : $this->title,
            'description' => is_string($this->description) && trim($this->description) !== '' ? trim($this->description) : null,
        ]);
    }

    public function rules(): array
    {
        return [
            'title'       => ['required', 'string', 'min:3', 'max:150'],
            'description' => ['nullable', 'string', 'max:2000'],
            // المسؤول يجب أن يكون عضواً في هذا الفريق
            'assigned_to' => ['nullable', 'integer', Rule::exists('team_members', 'student_id')->where('team_id', $this->teamId())],
            'priority'    => ['nullable', Rule::in(Task::PRIORITIES)],
            'due_date'    => ['nullable', 'date', 'after_or_equal:today'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required'          => 'عنوان المهمة مطلوب',
            'title.min'               => 'عنوان المهمة يجب ألا يقل عن 3 أحرف',
            'title.max'               => 'عنوان المهمة يجب ألا يزيد عن 150 حرفاً',
            'description.max'         => 'الوصف يجب ألا يزيد عن 2000 حرف',
            'assigned_to.integer'     => 'رقم العضو غير صالح',
            'assigned_to.exists'      => 'العضو المسؤول ليس من أعضاء هذا الفريق',
            'priority.in'             => 'الأولوية يجب أن تكون low أو medium أو high',
            'due_date.date'           => 'تاريخ التسليم غير صالح',
            'due_date.after_or_equal' => 'تاريخ التسليم يجب أن يكون اليوم أو بعده',
        ];
    }

    // رقم الفريق من الرابط
    protected function teamId(): ?int
    {
        return (int) $this->route('teamId') ?: null;
    }
}
