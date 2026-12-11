<?php

namespace App\Http\Requests\Supervisor;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

// تسجيل مشرف جديد (الحساب يبقى بانتظار موافقة الإدارة)
class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    // تنظيف المدخلات قبل الفحص
    protected function prepareForValidation(): void
    {
        $interests = $this->research_interests;

        if (is_array($interests)) {
            // حذف المسافات والعناصر الفارغة
            $interests = array_values(array_filter(
                array_map(fn ($i) => is_string($i) ? trim($i) : $i, $interests),
                fn ($i) => $i !== '' && $i !== null,
            ));
        }

        $this->merge([
            'name'               => is_string($this->name) ? trim($this->name) : $this->name,
            'email'              => is_string($this->email) ? strtolower(trim($this->email)) : $this->email,
            'employee_number'    => is_string($this->employee_number) ? strtoupper(trim($this->employee_number)) : $this->employee_number,
            'specialization'     => is_string($this->specialization) ? trim($this->specialization) : $this->specialization,
            'research_interests' => $interests,
        ]);
    }

    public function rules(): array
    {
        return [
            'name'  => ['required', 'string', 'min:3', 'max:100'],
            'email' => ['required', 'email', 'max:100', 'unique:supervisors,email'],

            // مثال: EMP-0248 (أحرف إنجليزية وأرقام وشرطة)
            'employee_number' => ['required', 'string', 'regex:/^[A-Z0-9-]{3,30}$/', 'unique:supervisors,employee_number'],

            'phone' => ['nullable', 'string', 'regex:/^\+?[0-9 ]{7,20}$/'],

            'academic_title' => ['required', Rule::in(array_keys(config('staff.academic_titles')))],
            'department'     => ['required', 'string', Rule::in(config('staff.departments'))],
            'specialization' => ['required', 'string', 'min:3', 'max:150'],

            'research_interests'   => ['nullable', 'array', 'max:' . config('staff.max_research_interests')],
            'research_interests.*' => ['string', 'distinct', 'min:2', 'max:60'],

            'max_teams' => ['required', 'integer', 'between:' . config('staff.min_teams') . ',' . config('staff.max_teams')],

            'password' => [
                'required', 'string', 'min:8', 'max:72', 'confirmed',
                // حرف صغير + حرف كبير + رقم + رمز
                'regex:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/',
            ],

            'terms' => ['accepted'],
        ];
    }

    public function messages(): array
    {
        $min = config('staff.min_teams');
        $max = config('staff.max_teams');

        return [
            'name.required' => 'الاسم مطلوب',
            'name.min'      => 'الاسم يجب أن يكون 3 أحرف على الأقل',
            'name.max'      => 'الاسم طويل جداً',

            'email.required' => 'البريد الإلكتروني مطلوب',
            'email.email'    => 'صيغة البريد الإلكتروني غير صحيحة',
            'email.max'      => 'البريد الإلكتروني طويل جداً',
            'email.unique'   => 'هذا البريد الإلكتروني مسجّل مسبقاً',

            'employee_number.required' => 'الرقم الوظيفي مطلوب',
            'employee_number.regex'    => 'الرقم الوظيفي يتكون من أحرف إنجليزية وأرقام وشرطة فقط، مثل EMP-0248',
            'employee_number.unique'   => 'هذا الرقم الوظيفي مسجّل مسبقاً',

            'phone.regex' => 'رقم الهاتف غير صحيح',

            'academic_title.required' => 'اللقب العلمي مطلوب',
            'academic_title.in'       => 'اللقب العلمي غير صحيح',
            'department.required'     => 'القسم مطلوب',
            'department.in'           => 'القسم المختار غير موجود في القائمة',
            'specialization.required' => 'التخصص الرئيسي مطلوب',
            'specialization.min'      => 'التخصص قصير جداً',
            'specialization.max'      => 'التخصص طويل جداً',

            'research_interests.array'      => 'التخصصات البحثية يجب أن تكون قائمة',
            'research_interests.max'        => 'الحد الأقصى ' . config('staff.max_research_interests') . ' تخصصات بحثية',
            'research_interests.*.distinct' => 'يوجد تخصص بحثي مكرر',
            'research_interests.*.min'      => 'التخصص البحثي قصير جداً',
            'research_interests.*.max'      => 'التخصص البحثي طويل جداً',

            'max_teams.required' => 'الطاقة الاستيعابية مطلوبة',
            'max_teams.integer'  => 'الطاقة الاستيعابية يجب أن تكون رقماً',
            'max_teams.between'  => "الطاقة الاستيعابية يجب أن تكون بين {$min} و {$max} فرق",

            'password.required'  => 'كلمة المرور مطلوبة',
            'password.min'       => 'كلمة المرور يجب أن تكون 8 أحرف على الأقل',
            'password.max'       => 'كلمة المرور طويلة جداً',
            'password.confirmed' => 'تأكيد كلمة المرور غير مطابق',
            'password.regex'     => 'كلمة المرور يجب أن تحتوي على حرف كبير وحرف صغير ورقم ورمز',

            'terms.accepted' => 'يجب الموافقة على الشروط',
        ];
    }
}
