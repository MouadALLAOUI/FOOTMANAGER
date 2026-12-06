<?php

namespace App\Http\Requests\Invitation;

use Illuminate\Foundation\Http\FormRequest;

class SendTournamentInvitationsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // TournamentPolicy::manage is checked in the controller.
    }

    public function rules(): array
    {
        return [
            'team_ids' => ['required', 'array', 'min:1', 'max:'.(int) config('invitations.max_per_batch')],
            'team_ids.*' => ['integer', 'distinct'],
            'message' => ['nullable', 'string', 'max:'.(int) config('invitations.note_max_length')],
            'expires_at' => ['nullable', 'date', 'after:now'],
        ];
    }
}
