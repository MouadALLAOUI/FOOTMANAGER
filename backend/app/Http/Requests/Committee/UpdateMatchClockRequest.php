<?php

namespace App\Http\Requests\Committee;

use Illuminate\Foundation\Http\FormRequest;

class UpdateMatchClockRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'committee';
    }

    public function rules(): array
    {
        return [
            'paused' => 'required_without:added_minutes|boolean',
            // the new total for the running half, so a repeated tap adds nothing; 30 is the events' limit
            'added_minutes' => 'required_without:paused|integer|min:0|max:30',
        ];
    }
}
