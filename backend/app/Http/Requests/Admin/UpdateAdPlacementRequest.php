<?php

namespace App\Http\Requests\Admin;

use App\Domains\Advertising\Models\AdPlacement;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateAdPlacementRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // route middleware: permission:ads.manage
    }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'surface' => ['sometimes', Rule::in(AdPlacement::SURFACES)],
            'page' => ['nullable', 'string', 'max:120'],
            'aspect_ratio' => ['nullable', 'string', 'max:10', 'regex:/^\d{1,2}:\d{1,2}$/'],
            'width' => ['nullable', 'integer', 'min:50', 'max:4000'],
            'height' => ['nullable', 'integer', 'min:50', 'max:4000'],
            'is_active' => ['sometimes', 'boolean'],
            'reference_price' => ['nullable', 'numeric', 'min:0', 'max:1000000'],
            'reference_price_max' => ['nullable', 'numeric', 'min:0', 'max:1000000', 'gte:reference_price'],
            'price_unit' => ['nullable', Rule::in(AdPlacement::PRICE_UNITS)],
            'max_concurrent' => ['sometimes', 'integer', 'min:1', 'max:20'],
            'display_rules' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'aspect_ratio.regex' => 'النسبة يجب أن تكون بصيغة مثل 16:9',
            'reference_price_max.gte' => 'الحد الأعلى يجب ألا يقل عن السعر المرجعي',
            'max_concurrent.min' => 'يلزم مكان واحد على الأقل',
        ];
    }
}
