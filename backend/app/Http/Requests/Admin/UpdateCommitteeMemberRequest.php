<?php

namespace App\Http\Requests\Admin;

use App\Models\CommitteeMember;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

// تعديل جزئي لبيانات عضو اللجنة ودوره
class UpdateCommitteeMemberRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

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
            'name'            => ['sometimes', 'required', 'string', 'min:3', 'max:100'],
            'email'           => ['sometimes', 'required', 'email', 'max:100', Rule::unique('committee_members', 'email')->ignore($id)],
            'employee_number' => ['sometimes', 'nullable', 'string', 'regex:/^[A-Z0-9-]{3,30}$/', Rule::unique('committee_members', 'employee_number')->ignore($id)],
            'phone'           => ['sometimes', 'nullable', 'string', 'regex:/^\+?[0-9 ]{7,20}$/'],
            'academic_title'  => ['sometimes', 'required', Rule::in(array_keys(config('staff.academic_titles')))],
            'department'      => ['sometimes', 'required', 'string', Rule::in(config('staff.departments'))],
            'role'            => ['sometimes', 'required', Rule::in(CommitteeMember::ROLES)],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required'          => 'الاسم لا يمكن أن يكون فارغاً',
            'name.min'               => 'الاسم قصير جداً',
            'email.required'         => 'البريد الإلكتروني لا يمكن أن يكون فارغاً',
            'email.email'            => 'صيغة البريد الإلكتروني غير صحيحة',
            'email.unique'           => 'هذا البريد مستخدم لعضو لجنة آخر',
            'employee_number.regex'  => 'الرقم الوظيفي: أحرف إنجليزية كبيرة وأرقام وشرطة فقط، مثل EMP-0060',
            'employee_number.unique' => 'هذا الرقم الوظيفي مستخدم لعضو لجنة آخر',
            'phone.regex'            => 'رقم الهاتف غير صالح',
            'academic_title.in'      => 'اللقب العلمي غير صالح',
            'department.in'          => 'القسم غير موجود في قائمة الأقسام',
            'role.in'                => 'الدور يجب أن يكون chair أو member',
        ];
    }
}
