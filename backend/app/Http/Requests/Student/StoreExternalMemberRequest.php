<?php

namespace App\Http\Requests\Student;

use Illuminate\Foundation\Http\FormRequest;

class StoreExternalMemberRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'name'  => is_string($this->name) ? trim($this->name) : $this->name,
            'email' => is_string($this->email) ? strtolower(trim($this->email)) : $this->email,
        ]);
    }

    public function rules(): array
    {
        return [
            'name'  => ['required', 'string', 'min:3', 'max:100'],
            // لا يكون لطالب مسجّل: المسجّل يُدعى بالدعوة العادية
            'email' => ['required', 'email', 'max:100', 'unique:students,email'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required'  => 'الاسم مطلوب',
            'name.min'       => 'الاسم يجب أن يكون 3 أحرف على الأقل',
            'name.max'       => 'الاسم طويل جداً (100 حرف كحد أقصى)',

            'email.required' => 'البريد الإلكتروني مطلوب',
            'email.email'    => 'صيغة البريد الإلكتروني غير صحيحة',
            'email.max'      => 'البريد الإلكتروني طويل جداً',
            'email.unique'   => 'هذا البريد لطالب مسجّل في المنصة، استخدم الدعوة العادية',
        ];
    }
}
