<?php

namespace App\Http\Requests\Admin;

use App\Domains\Subscription\Enums\FeatureScope;
use App\Domains\Subscription\Enums\FeatureType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreFeatureRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'admin';
    }

    public function rules(): array
    {
        return [
            'key' => ['required', 'string', 'max:100', 'regex:/^[a-z][a-z0-9_]*$/', 'unique:features,key'],
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'type' => ['required', Rule::enum(FeatureType::class)],
            'scope' => ['required', Rule::enum(FeatureScope::class)],
            'is_active' => 'sometimes|boolean',
        ];
    }

    public function messages(): array
    {
        return [
            'key.required' => 'معرف الميزة مطلوب.',
            'key.unique' => 'هذا المعرف مستخدم بالفعل.',
            'key.regex' => 'المعرف يجب أن يبدأ بحرف إنجليزي صغير ويحتوي على أحرف وأرقام و_ فقط.',
            'name.required' => 'اسم الميزة مطلوب.',
        ];
    }
}
