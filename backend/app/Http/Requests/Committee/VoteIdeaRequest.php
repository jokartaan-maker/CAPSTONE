<?php

namespace App\Http\Requests\Committee;

use App\Models\IdeaVote;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class VoteIdeaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    // السبب يُحفظ فقط مع الرفض، ومع الموافقة يُتجاهل
    protected function prepareForValidation(): void
    {
        if ($this->input('vote') === 'approve') {
            $this->merge(['reason' => null]);
        }
    }

    public function rules(): array
    {
        return [
            'vote'   => ['required', Rule::in(IdeaVote::VOTES)],
            'reason' => ['nullable', 'required_if:vote,reject', 'string', 'min:10', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'vote.required'      => 'اختر موافق أو رافض',
            'vote.in'            => 'التصويت يجب أن يكون approve أو reject',
            'reason.required_if' => 'سبب الرفض مطلوب',
            'reason.min'         => 'سبب الرفض يجب أن يكون 10 أحرف على الأقل',
            'reason.max'         => 'سبب الرفض طويل جداً (1000 حرف كحد أقصى)',
        ];
    }
}
