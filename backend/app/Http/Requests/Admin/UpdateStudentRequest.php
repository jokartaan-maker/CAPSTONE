<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

// الإدارة تعدّل كل بيانات الطالب عدا كلمة المرور (تعديل جزئي، نفس قواعد التسجيل)
class UpdateStudentRequest extends FormRequest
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
            'name'              => ['sometimes', 'required', 'string', 'min:3', 'max:100'],
            'email'             => ['sometimes', 'required', 'email', 'max:100', Rule::unique('students', 'email')->ignore($id)],
            'university_number' => ['sometimes', 'required', 'digits_between:6,20', Rule::unique('students', 'university_number')->ignore($id)],
            'major'             => ['sometimes', 'required', 'string', Rule::in(config('students.majors'))],
            'study_year'        => ['sometimes', 'required', 'integer', Rule::in(config('students.study_years'))],
            'phone'             => ['sometimes', 'nullable', 'string', 'regex:/^\+?[0-9 ]{7,20}$/'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required'                    => 'الاسم لا يمكن أن يكون فارغاً',
            'name.min'                         => 'الاسم قصير جداً',
            'email.required'                   => 'البريد الإلكتروني لا يمكن أن يكون فارغاً',
            'email.email'                      => 'صيغة البريد الإلكتروني غير صحيحة',
            'email.unique'                     => 'هذا البريد مستخدم لطالب آخر',
            'university_number.required'       => 'الرقم الجامعي لا يمكن أن يكون فارغاً',
            'university_number.digits_between' => 'الرقم الجامعي من 6 إلى 20 رقماً',
            'university_number.unique'         => 'هذا الرقم الجامعي مستخدم لطالب آخر',
            'major.in'                         => 'القسم غير موجود في قائمة الأقسام',
            'study_year.in'                    => 'السنة الدراسية غير صالحة',
            'phone.regex'                      => 'رقم الهاتف غير صالح',
        ];
    }
}
