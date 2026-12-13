<?php

namespace App\Http\Requests\Admin;

use App\Models\AcademicTerm;
use Illuminate\Foundation\Http\FormRequest;

// كل روابط الإحصائيات تقبل ?term_id= (الافتراضي: الفصل الحالي)
class StatisticsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'term_id' => ['nullable', 'integer', 'exists:academic_terms,id'],
        ];
    }

    public function messages(): array
    {
        return [
            'term_id.integer' => 'رقم الفصل غير صالح',
            'term_id.exists'  => 'الفصل الدراسي غير موجود',
        ];
    }

    // الفصل المطلوب، أو الحالي إذا لم يُحدَّد
    public function term(): ?AcademicTerm
    {
        $id = $this->validated('term_id');

        return $id ? AcademicTerm::find($id) : AcademicTerm::current();
    }
}
