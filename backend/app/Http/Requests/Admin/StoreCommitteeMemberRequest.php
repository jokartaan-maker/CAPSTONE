<?php

namespace App\Http\Requests\Admin;

use App\Models\CommitteeMember;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

// إنشاء حساب عضو لجنة (بلا كلمة مرور: يعيّنها العضو بنفسه من "نسيت كلمة المرور")
class StoreCommitteeMemberRequest extends FormRequest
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
        return [
            'name'            => ['required', 'string', 'min:3', 'max:100'],
            'email'           => ['required', 'email', 'max:100', 'unique:committee_members,email'],
            'employee_number' => ['nullable', 'string', 'regex:/^[A-Z0-9-]{3,30}$/', 'unique:committee_members,employee_number'],
            'phone'           => ['nullable', 'string', 'regex:/^\+?[0-9 ]{7,20}$/'],
            'academic_title'  => ['required', Rule::in(array_keys(config('staff.academic_titles')))],
            'department'      => ['required', 'string', Rule::in(config('staff.departments'))],
            'role'            => ['sometimes', Rule::in(CommitteeMember::ROLES)],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required'           => 'الاسم مطلوب',
            'name.min'                => 'الاسم قصير جداً',
            'email.required'          => 'البريد الإلكتروني مطلوب',
            'email.email'             => 'صيغة البريد الإلكتروني غير صحيحة',
            'email.unique'            => 'هذا البريد مستخدم لعضو لجنة آخر',
            'employee_number.regex'   => 'الرقم الوظيفي: أحرف إنجليزية كبيرة وأرقام وشرطة فقط، مثل EMP-0060',
            'employee_number.unique'  => 'هذا الرقم الوظيفي مستخدم لعضو لجنة آخر',
            'phone.regex'             => 'رقم الهاتف غير صالح',
            'academic_title.required' => 'اللقب العلمي مطلوب',
            'academic_title.in'       => 'اللقب العلمي غير صالح',
            'department.required'     => 'القسم مطلوب',
            'department.in'           => 'القسم غير موجود في قائمة الأقسام',
            'role.in'                 => 'الدور يجب أن يكون chair أو member',
        ];
    }
}
