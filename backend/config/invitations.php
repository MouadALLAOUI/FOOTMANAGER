<?php

// Smart Invitation Center limits. No platform policy existed, so these are
// conservative defaults that can be tuned per environment.
return [
    // Longest private note a sender can attach to one invitation.
    'note_max_length' => (int) env('INVITATIONS_NOTE_MAX', 500),

    // Most invitations one sender may create in a rolling 24 hours (players + teams).
    'max_per_day' => (int) env('INVITATIONS_MAX_PER_DAY', 60),

    // Most recipients in one send action.
    'max_per_batch' => (int) env('INVITATIONS_MAX_PER_BATCH', 30),

    // Reminders per invitation, and the minimum gap between two reminders.
    'max_reminders' => (int) env('INVITATIONS_MAX_REMINDERS', 2),
    'reminder_cooldown_hours' => (int) env('INVITATIONS_REMINDER_COOLDOWN_HOURS', 24),

    // Default response window when the sender gives no deadline.
    'default_ttl_hours' => (int) env('INVITATIONS_DEFAULT_TTL_HOURS', 72),
];
