<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => 'required|string|max:255',
            // Deleted accounts still hold their email and phone: a new registration may not take them over.
            'email' => ['nullable', 'email', 'max:255', Rule::unique('users', 'email')],
            'phone' => ['required', 'string', 'max:20', Rule::unique('users', 'phone')],
            'is_whatsapp' => 'boolean',
            'password' => 'required|string|min:8',
            'team_name' => 'nullable|string|max:255',
            'member_count' => 'nullable|integer|min:1',
            'team_category' => 'nullable|in:adult,teenager,children',
            'association_name' => 'nullable|string|max:255',
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'الاسم مطلوب',
            'email.unique' => 'البريد الإلكتروني مسجل بالفعل',
            'phone.required' => 'رقم الهاتف مطلوب',
            'phone.unique' => 'رقم الهاتف مسجل بالفعل',
            'password.required' => 'كلمة المرور مطلوبة',
            'password.min' => 'كلمة المرور يجب أن تكون 8 أحرف على الأقل',
            'team_name.required' => 'اسم الفريق مطلوب',
            'member_count.required' => 'عدد أعضاء الفريق مطلوب',
            'member_count.min' => 'يجب أن يكون عدد الأعضاء 1 على الأقل',
            'team_category.required' => 'فئة الفريق مطلوبة',
            'team_category.in' => 'فئة الفريق غير صحيحة',
        ];
    }
}
