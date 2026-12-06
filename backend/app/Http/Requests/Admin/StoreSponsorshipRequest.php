<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreSponsorshipRequest extends FormRequest
{
    public const LEVELS = ['sponsor', 'featured_sponsor'];

    public function authorize(): bool
    {
        return true; // route middleware: permission:ads.manage
    }

    public function rules(): array
    {
        $required = $this->route('sponsorship') ? 'sometimes' : 'required';

        return [
            'advertiser_id' => [$required, 'integer', 'exists:advertisers,id'],
            'tournament_id' => [$required, 'integer', 'exists:tournaments,id'],
            'level' => [$required, Rule::in(self::LEVELS)],
            'starts_at' => [$required, 'date'],
            'ends_at' => [$required, 'date', 'after:starts_at'],
            'agreed_amount' => ['nullable', 'numeric', 'min:0', 'max:1000000'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }

    public function messages(): array
    {
        return [
            'advertiser_id.required' => 'اختر المعلن',
            'tournament_id.required' => 'اختر البطولة',
            'level.required' => 'اختر مستوى الرعاية',
            'level.in' => 'مستوى رعاية غير معروف',
            'starts_at.required' => 'تاريخ البداية مطلوب',
            'ends_at.required' => 'تاريخ النهاية مطلوب',
            'ends_at.after' => 'يجب أن تكون النهاية بعد البداية',
        ];
    }
}
