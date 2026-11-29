<?php

namespace App\Http\Requests\Admin;

use App\Domains\Subscription\Enums\FeatureScope;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * The key and type of a feature are fixed once created: plans, code and history refer to them.
 */
class UpdateFeatureRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'admin';
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'scope' => ['required', Rule::enum(FeatureScope::class)],
            'is_active' => 'sometimes|boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'اسم الميزة مطلوب.',
        ];
    }
}
