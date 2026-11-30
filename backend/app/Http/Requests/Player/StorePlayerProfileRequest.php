<?php

namespace App\Http\Requests\Player;

use App\Domains\Player\Models\Player;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePlayerProfileRequest extends FormRequest
{
    /** Only the account linked to this player may ask to correct its details. */
    public function authorize(): bool
    {
        $player = $this->route('player');

        return $player instanceof Player && $player->user_id === $this->user()?->id;
    }

    public function rules(): array
    {
        return [
            'height_cm' => ['nullable', 'integer', 'between:100,230'],
            'weight_kg' => ['nullable', 'numeric', 'between:30,200'],
            'preferred_foot' => ['nullable', Rule::in(['right', 'left', 'both'])],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^\+?[0-9 ]{8,20}$/'],
        ];
    }

    public function messages(): array
    {
        return [
            'height_cm.between' => 'الطول يجب أن يكون بين 100 و230 سم.',
            'weight_kg.between' => 'الوزن يجب أن يكون بين 30 و200 كغ.',
            'phone.regex' => 'رقم الهاتف غير صالح.',
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            if (! collect($this->only(['height_cm', 'weight_kg', 'preferred_foot', 'phone']))->filter(fn ($v) => $v !== null && $v !== '')->count()) {
                $validator->errors()->add('height_cm', 'أدخل معلومة واحدة على الأقل.');
            }
        });
    }
}
