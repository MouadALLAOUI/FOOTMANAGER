<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreAdCampaignRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // route middleware: permission:ads.manage
    }

    /** Shared by create and update; update makes the required fields optional. */
    public function rules(): array
    {
        $required = $this->isMethod('post') && ! $this->route('campaign') ? 'required' : 'sometimes';

        return [
            'advertiser_id' => [$required, 'integer', 'exists:advertisers,id'],
            'placement_id' => [$required, 'integer', 'exists:ad_placements,id'],
            'title' => [$required, 'string', 'max:150'],
            'creative' => ['nullable', 'image', 'mimes:jpeg,png,jpg,webp', 'max:3072'],
            'creative_alt' => ['nullable', 'string', 'max:200'],
            'target_url' => ['nullable', 'url:http,https', 'max:255', function ($attribute, $value, $fail) {
                // An ad link must go to a public site, never to this machine or a bare address (spec §8).
                $host = strtolower((string) parse_url($value, PHP_URL_HOST));
                if ($host === 'localhost' || str_ends_with($host, '.localhost') || filter_var(trim($host, '[]'), FILTER_VALIDATE_IP)) {
                    $fail('رابط الإعلان يجب أن يكون موقعاً عاماً، لا عنواناً محلياً أو رقمياً');
                }
            }],
            'starts_at' => [$required, 'date'],
            'ends_at' => [$required, 'date', 'after:starts_at'],
            'city' => ['nullable', 'string', 'max:100'],
            'agreed_price' => ['nullable', 'numeric', 'min:0', 'max:1000000'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'frequency_cap' => ['nullable', 'integer', 'min:1', 'max:50'],
        ];
    }

    public function messages(): array
    {
        return [
            'advertiser_id.required' => 'اختر المعلن',
            'placement_id.required' => 'اختر المساحة الإعلانية',
            'title.required' => 'عنوان الحملة مطلوب',
            'starts_at.required' => 'تاريخ البداية مطلوب',
            'ends_at.required' => 'تاريخ النهاية مطلوب',
            'ends_at.after' => 'يجب أن تكون النهاية بعد البداية',
            'target_url.url' => 'الرابط يجب أن يبدأ بـ http أو https',
            'creative.image' => 'الملف المرفوع ليس صورة صالحة',
            'creative.mimes' => 'يُسمح فقط بـ JPG أو PNG أو WEBP',
            'creative.max' => 'حجم الصورة يتجاوز 3MB',
        ];
    }
}
