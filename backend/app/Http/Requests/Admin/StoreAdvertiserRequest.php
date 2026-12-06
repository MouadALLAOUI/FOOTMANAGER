<?php

namespace App\Http\Requests\Admin;

use App\Domains\Advertising\Models\Advertiser;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreAdvertiserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // route middleware: permission:ads.manage
    }

    /** Shared by create and update; update makes the required fields optional. */
    public function rules(): array
    {
        $required = $this->isMethod('post') && ! $this->route('advertiser') ? 'required' : 'sometimes';

        return [
            'name' => [$required, 'string', 'max:150'],
            'contact_name' => ['nullable', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+\s\-()]{6,30}$/'],
            'email' => ['nullable', 'email', 'max:190'],
            'category' => [$required, Rule::in(Advertiser::CATEGORIES)],
            'city' => ['nullable', 'string', 'max:100'],
            'scope' => ['nullable', Rule::in(Advertiser::SCOPES)],
            'logo' => ['nullable', 'image', 'mimes:jpeg,png,jpg,webp', 'max:2048'],
            'remove_logo' => ['nullable', 'boolean'],
            'links' => ['nullable', 'array', 'max:6'],
            // Only http(s): no javascript:, data: or other schemes in admin-entered links (spec §8).
            'links.*' => ['nullable', 'url:http,https', 'max:255'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'اسم المعلن مطلوب',
            'category.required' => 'اختر فئة المعلن',
            'category.in' => 'فئة غير معروفة',
            'phone.regex' => 'رقم الهاتف غير صالح',
            'email.email' => 'البريد الإلكتروني غير صالح',
            'links.*.url' => 'الرابط يجب أن يبدأ بـ http أو https',
            'logo.image' => 'الملف المرفوع ليس صورة صالحة',
            'logo.mimes' => 'يُسمح فقط بـ JPG أو PNG أو WEBP',
            'logo.max' => 'حجم الشعار يتجاوز 2MB',
        ];
    }
}
