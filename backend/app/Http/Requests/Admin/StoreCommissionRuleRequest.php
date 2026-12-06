<?php

namespace App\Http\Requests\Admin;

use App\Domains\Finance\Models\CommissionRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCommissionRuleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // route middleware: permission:commissions.manage
    }

    public function rules(): array
    {
        $required = $this->route('rule') ? 'sometimes' : 'required';

        return [
            'name' => [$required, 'string', 'max:120'],
            'applies_to' => [$required, Rule::in(CommissionRule::AREAS)],
            'kind' => [$required, Rule::in(CommissionRule::KINDS)],
            'value' => [$required, 'numeric', 'gt:0', 'max:1000000'],
            'cap' => ['nullable', 'numeric', 'gt:0', 'max:1000000'],
            'min_amount' => ['nullable', 'numeric', 'min:0', 'max:1000000'],
            'cities' => ['nullable', 'array', 'max:50'],
            'cities.*' => ['string', 'max:100'],
            'exempt_user_ids' => ['nullable', 'array', 'max:200'],
            'exempt_user_ids.*' => ['integer', 'exists:users,id'],
            'effective_from' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }

    /** A percent is at most 100. */
    public function withValidator($validator): void
    {
        $validator->after(function ($v) {
            $kind = $this->input('kind', $this->route('rule')?->kind);
            if ($kind === 'percent' && (float) $this->input('value', 0) > 100) {
                $v->errors()->add('value', 'النسبة لا تتجاوز 100%');
            }
        });
    }

    public function messages(): array
    {
        return [
            'name.required' => 'اسم القاعدة مطلوب',
            'applies_to.required' => 'اختر نوع الحساب',
            'kind.required' => 'اختر نسبة أو مبلغاً ثابتاً',
            'value.required' => 'القيمة مطلوبة',
            'value.gt' => 'القيمة يجب أن تكون أكبر من صفر',
            'exempt_user_ids.*.exists' => 'حساب مستثنى غير موجود',
        ];
    }
}
