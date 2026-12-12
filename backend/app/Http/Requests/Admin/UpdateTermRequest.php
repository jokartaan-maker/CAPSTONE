<?php

namespace App\Http\Requests\Admin;

use App\Models\AcademicTerm;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

// تعديل جزئي: يُرسل فقط ما يُراد تعديله
// القيم غير المرسلة تُؤخذ من الفصل في قاعدة البيانات عند فحص التكرار والتواريخ
class UpdateTermRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'academic_year' => ['sometimes', 'required', 'string', 'regex:/^\d{4}-\d{4}$/'],
            'semester'      => ['sometimes', 'required', Rule::in(array_keys(AcademicTerm::SEMESTERS))],
            'start_date'    => ['sometimes', 'required', 'date'],
            'end_date'      => ['sometimes', 'required', 'date'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                $term = AcademicTerm::find($this->route('id'));

                if (! $term || $validator->errors()->isNotEmpty()) {
                    return;   // الفصل غير موجود (404 من الـ Controller) أو توجد أخطاء صيغة
                }

                // القيم النهائية بعد التعديل
                $year     = (string) $this->input('academic_year', $term->academic_year);
                $semester = (string) $this->input('semester', $term->semester);
                $start    = $this->input('start_date', $term->start_date->toDateString());
                $end      = $this->input('end_date', $term->end_date->toDateString());

                if (preg_match('/^(\d{4})-(\d{4})$/', $year, $m) && (int) $m[2] !== (int) $m[1] + 1) {
                    $validator->errors()->add('academic_year', 'السنة الدراسية يجب أن تكون سنتين متتاليتين، مثل 2026-2027');
                }

                $duplicate = AcademicTerm::where('academic_year', $year)
                    ->where('semester', $semester)
                    ->where('id', '!=', $term->id)
                    ->exists();

                if ($duplicate) {
                    $validator->errors()->add('semester', 'هذا الفصل موجود مسبقاً في نفس السنة الدراسية');
                }

                if (strtotime($end) <= strtotime($start)) {
                    $validator->errors()->add('end_date', 'تاريخ النهاية يجب أن يكون بعد تاريخ البداية');
                }
            },
        ];
    }

    public function messages(): array
    {
        return [
            'academic_year.required' => 'السنة الدراسية لا يمكن أن تكون فارغة',
            'academic_year.regex'    => 'صيغة السنة الدراسية يجب أن تكون مثل 2026-2027',
            'semester.required'      => 'نوع الفصل لا يمكن أن يكون فارغاً',
            'semester.in'            => 'نوع الفصل يجب أن يكون first أو second أو summer',
            'start_date.required'    => 'تاريخ البداية لا يمكن أن يكون فارغاً',
            'start_date.date'        => 'تاريخ البداية غير صالح',
            'end_date.required'      => 'تاريخ النهاية لا يمكن أن يكون فارغاً',
            'end_date.date'          => 'تاريخ النهاية غير صالح',
        ];
    }
}
