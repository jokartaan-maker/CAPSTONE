<?php

namespace App\Http\Requests\Committee;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

// تقييم طالب أو أكثر من الفريق في طلب واحد
class EvaluateTeamRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $criteria = config('committee.evaluation_criteria');

        $rules = [
            'evaluations'              => ['required', 'array', 'min:1', 'max:10'],
            // الطالب يجب أن يكون عضواً في هذا الفريق
            'evaluations.*.student_id' => [
                'required', 'integer', 'distinct',
                Rule::exists('team_members', 'student_id')->where('team_id', $this->route('teamId')),
            ],
            'evaluations.*.feedback'   => ['nullable', 'string', 'max:1000'],
        ];

        foreach ($criteria as $key => $criterion) {
            $rules["evaluations.*.{$key}"] = ['required', 'numeric', 'min:0', 'max:' . $criterion['max'], 'decimal:0,2'];
        }

        return $rules;
    }

    public function messages(): array
    {
        $messages = [
            'evaluations.required'              => 'أرسل تقييم طالب واحد على الأقل',
            'evaluations.array'                 => 'التقييمات يجب أن تكون قائمة',
            'evaluations.min'                   => 'أرسل تقييم طالب واحد على الأقل',
            'evaluations.max'                   => 'عدد التقييمات أكبر من المسموح',
            'evaluations.*.student_id.required' => 'رقم الطالب مطلوب',
            'evaluations.*.student_id.integer'  => 'رقم الطالب غير صالح',
            'evaluations.*.student_id.distinct' => 'الطالب مكرر في نفس الطلب',
            'evaluations.*.student_id.exists'   => 'الطالب ليس عضواً في هذا الفريق',
            'evaluations.*.feedback.max'        => 'الملاحظة طويلة جداً (1000 حرف كحد أقصى)',
        ];

        foreach (config('committee.evaluation_criteria') as $key => $criterion) {
            $messages["evaluations.*.{$key}.required"] = "علامة «{$criterion['label']}» مطلوبة";
            $messages["evaluations.*.{$key}.numeric"]  = "علامة «{$criterion['label']}» يجب أن تكون رقماً";
            $messages["evaluations.*.{$key}.min"]      = "علامة «{$criterion['label']}» لا تقل عن 0";
            $messages["evaluations.*.{$key}.max"]      = "علامة «{$criterion['label']}» لا تزيد عن {$criterion['max']}";
            $messages["evaluations.*.{$key}.decimal"]  = "علامة «{$criterion['label']}» بمنزلتين عشريتين كحد أقصى";
        }

        return $messages;
    }
}
