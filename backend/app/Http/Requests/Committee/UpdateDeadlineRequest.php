<?php

namespace App\Http\Requests\Committee;

use App\Models\AcademicTerm;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

// تعديل جزئي: يُرسل فقط الحقل المراد تعديله
class UpdateDeadlineRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title'       => [
                'sometimes', 'required', 'string', 'min:3', 'max:150',
                Rule::unique('deadlines', 'title')
                    ->where('academic_term_id', AcademicTerm::current()?->id)
                    ->ignore($this->route('id')),
            ],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'due_at'      => ['sometimes', 'required', 'date'],         // عند التعديل: تمديد أو تقديم
            'allow_late'  => ['sometimes', 'boolean'],
            'max_score'   => ['sometimes', 'required', 'integer', 'min:1', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required'     => 'اسم المرحلة لا يمكن أن يكون فارغاً',
            'title.min'          => 'اسم المرحلة قصير جداً',
            'title.max'          => 'اسم المرحلة طويل جداً (150 حرف كحد أقصى)',
            'title.unique'       => 'توجد مرحلة بنفس الاسم في الفصل الحالي',
            'description.max'    => 'الوصف طويل جداً (2000 حرف كحد أقصى)',
            'due_at.required'    => 'موعد التسليم لا يمكن أن يكون فارغاً',
            'due_at.date'        => 'موعد التسليم غير صالح',
            'allow_late.boolean' => 'قيمة "يقبل التأخير" يجب أن تكون true أو false',
            'max_score.required' => 'العلامة العظمى لا يمكن أن تكون فارغة',
            'max_score.integer'  => 'العلامة العظمى يجب أن تكون رقماً صحيحاً',
            'max_score.min'      => 'العلامة العظمى يجب أن تكون 1 على الأقل',
            'max_score.max'      => 'العلامة العظمى لا تتجاوز 100',
        ];
    }
}
