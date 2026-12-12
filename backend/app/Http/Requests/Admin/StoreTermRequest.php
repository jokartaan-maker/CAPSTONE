<?php

namespace App\Http\Requests\Admin;

use App\Models\AcademicTerm;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreTermRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // السنة الدراسية بصيغة 2026-2027
            'academic_year' => ['required', 'string', 'regex:/^\d{4}-\d{4}$/'],
            'semester'      => [
                'required', Rule::in(array_keys(AcademicTerm::SEMESTERS)),
                // لا يتكرر نفس الفصل في نفس السنة
                Rule::unique('academic_terms', 'semester')->where('academic_year', $this->input('academic_year')),
            ],
            'start_date'    => ['required', 'date'],
            'end_date'      => ['required', 'date', 'after:start_date'],
        ];
    }

    // السنة الثانية = الأولى + 1 (مثلاً 2026-2027 صحيحة، 2026-2028 خاطئة)
    public function after(): array
    {
        return [
            function (Validator $validator) {
                $year = (string) $this->input('academic_year');

                if (preg_match('/^(\d{4})-(\d{4})$/', $year, $m) && (int) $m[2] !== (int) $m[1] + 1) {
                    $validator->errors()->add('academic_year', 'السنة الدراسية يجب أن تكون سنتين متتاليتين، مثل 2026-2027');
                }
            },
        ];
    }

    public function messages(): array
    {
        return [
            'academic_year.required' => 'السنة الدراسية مطلوبة',
            'academic_year.regex'    => 'صيغة السنة الدراسية يجب أن تكون مثل 2026-2027',
            'semester.required'      => 'نوع الفصل مطلوب',
            'semester.in'            => 'نوع الفصل يجب أن يكون first أو second أو summer',
            'semester.unique'        => 'هذا الفصل موجود مسبقاً في نفس السنة الدراسية',
            'start_date.required'    => 'تاريخ البداية مطلوب',
            'start_date.date'        => 'تاريخ البداية غير صالح',
            'end_date.required'      => 'تاريخ النهاية مطلوب',
            'end_date.date'          => 'تاريخ النهاية غير صالح',
            'end_date.after'         => 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية',
        ];
    }
}
