<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StudentIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'major'      => ['nullable', 'string', Rule::in(config('students.majors'))],
            'study_year' => ['nullable', 'integer', Rule::in(config('students.study_years'))],
            'has_team'   => ['nullable', 'boolean'],                 // في فريق في الفصل الحالي
            'is_active'  => ['nullable', 'boolean'],
            'search'     => ['nullable', 'string', 'max:100'],       // الاسم أو البريد أو الرقم الجامعي
        ];
    }

    public function messages(): array
    {
        return [
            'major.in'           => 'القسم غير موجود في قائمة الأقسام',
            'study_year.in'      => 'السنة الدراسية غير صالحة',
            'has_team.boolean'   => 'قيمة has_team يجب أن تكون 1 أو 0',
            'is_active.boolean'  => 'قيمة is_active يجب أن تكون 1 أو 0',
            'search.max'         => 'نص البحث طويل جداً',
        ];
    }
}
