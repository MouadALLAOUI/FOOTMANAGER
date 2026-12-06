<?php

namespace App\Http\Requests\Committee;

use Illuminate\Foundation\Http\FormRequest;

class CreateFreeTeamRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'committee';
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:60',
            'manager_phone' => ['nullable', 'string', 'max:30', 'regex:/^\+?[0-9][0-9\s\-]{4,}$/'],
        ];
    }

    public function messages(): array
    {
        return [
            'manager_phone.regex' => 'رقم الهاتف غير صالح',
            'name.required' => 'اسم الفريق مطلوب',
            'name.max' => 'اسم الفريق يجب ألا يتجاوز 60 حرفاً',
        ];
    }
}
