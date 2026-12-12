<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

// الإدارة تعدّل كل بيانات المشرف (تعديل جزئي، نفس قواعد التسجيل)
class UpdateSupervisorRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    // توحيد البريد قبل فحص التكرار
    protected function prepareForValidation(): void
    {
        if ($this->has('email')) {
            $this->merge(['email' => strtolower(trim((string) $this->input('email')))]);
        }
    }

    public function rules(): array
    {
        $id = $this->route('id');

        return [
            'name'                 => ['sometimes', 'required', 'string', 'min:3', 'max:100'],
            'email'                => ['sometimes', 'required', 'email', 'max:100', Rule::unique('supervisors', 'email')->ignore($id)],
            'employee_number'      => ['sometimes', 'required', 'string', 'regex:/^[A-Z0-9-]{3,30}$/', Rule::unique('supervisors', 'employee_number')->ignore($id)],
            'phone'                => ['sometimes', 'nullable', 'string', 'regex:/^\+?[0-9 ]{7,20}$/'],
            'academic_title'       => ['sometimes', 'required', Rule::in(array_keys(config('staff.academic_titles')))],
            'department'           => ['sometimes', 'required', 'string', Rule::in(config('staff.departments'))],
            'specialization'       => ['sometimes', 'required', 'string', 'min:3', 'max:150'],
            'research_interests'   => ['sometimes', 'nullable', 'array', 'max:' . config('staff.max_research_interests')],
            'research_interests.*' => ['string', 'distinct', 'min:2', 'max:60'],
            'max_teams'            => ['sometimes', 'required', 'integer', 'between:' . config('staff.min_teams') . ',' . config('staff.max_teams')],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required'               => 'الاسم لا يمكن أن يكون فارغاً',
            'name.min'                    => 'الاسم قصير جداً',
            'name.max'                    => 'الاسم طويل جداً',
            'email.required'              => 'البريد الإلكتروني لا يمكن أن يكون فارغاً',
            'email.email'                 => 'صيغة البريد الإلكتروني غير صحيحة',
            'email.unique'                => 'هذا البريد مستخدم لمشرف آخر',
            'employee_number.required'    => 'الرقم الوظيفي لا يمكن أن يكون فارغاً',
            'employee_number.regex'       => 'الرقم الوظيفي: أحرف إنجليزية كبيرة وأرقام وشرطة فقط، مثل EMP-0248',
            'employee_number.unique'      => 'هذا الرقم الوظيفي مستخدم لمشرف آخر',
            'phone.regex'                 => 'رقم الهاتف غير صالح',
            'academic_title.in'           => 'اللقب العلمي غير صالح',
            'department.in'               => 'القسم غير موجود في قائمة الأقسام',
            'specialization.min'          => 'التخصص قصير جداً',
            'research_interests.max'      => 'عدد الاهتمامات البحثية أكبر من المسموح',
            'research_interests.*.distinct' => 'اهتمام بحثي مكرر',
            'max_teams.between'           => 'الحد الأقصى للفرق بين ' . config('staff.min_teams') . ' و' . config('staff.max_teams'),
        ];
    }
}
