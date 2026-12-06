<?php

namespace App\Domains\Invitation\Support;

use Illuminate\Database\Eloquent\Model;

/**
 * One lifecycle for both invitation kinds.
 *
 * Stored statuses: pending/sent, accepted, declined, cancelled.
 * Displayed statuses add "viewed" (opened, no answer yet) and "expired"
 * (deadline passed with no answer). Delivery is never claimed: the push
 * provider gives no receipt here.
 */
class InvitationState
{
    public const SENT = 'sent';

    public const VIEWED = 'viewed';

    public const ACCEPTED = 'accepted';

    public const DECLINED = 'declined';

    public const EXPIRED = 'expired';

    public const CANCELLED = 'cancelled';

    /** Stored values that still wait for the recipient. */
    public const OPEN_STORED = ['pending', 'sent'];

    public static function of(Model $invitation): string
    {
        $stored = (string) $invitation->status;

        if ($stored === 'accepted') {
            return self::ACCEPTED;
        }
        if ($stored === 'declined') {
            return self::DECLINED;
        }
        if ($stored === 'cancelled') {
            return self::CANCELLED;
        }
        if ($invitation->expires_at && $invitation->expires_at->isPast()) {
            return self::EXPIRED;
        }

        return $invitation->viewed_at ? self::VIEWED : self::SENT;
    }

    /** The recipient can still answer. */
    public static function isOpen(Model $invitation): bool
    {
        return in_array(self::of($invitation), [self::SENT, self::VIEWED], true);
    }
}
