<?php

namespace App\Http\Requests\Invitation;

use Illuminate\Foundation\Http\FormRequest;

class SendPlayerInvitationsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Ownership of the match is checked in PlayerInvitationService::matchFor.
    }

    public function rules(): array
    {
        return [
            'match_request_id' => ['required', 'integer', 'exists:match_requests,id'],
            'player_ids' => ['required', 'array', 'min:1', 'max:'.(int) config('invitations.max_per_batch')],
            'player_ids.*' => ['integer', 'distinct'],
            'message' => ['nullable', 'string', 'max:'.(int) config('invitations.note_max_length')],
            'expires_at' => ['nullable', 'date', 'after:now'],
        ];
    }
}
