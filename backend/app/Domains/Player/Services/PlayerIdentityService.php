<?php

namespace App\Domains\Player\Services;

use App\Domains\Player\Models\Player;

/**
 * Recognises the same person across teams and tournaments by the identity number (CIN).
 * The name is never used to decide that two records are the same person: a typo in a name
 * must not send a player to somebody else's record.
 */
class PlayerIdentityService
{
    public const TYPE_CIN = 'cin';

    /** Canonical form of an identity number: upper case, letters and digits only. */
    public static function normalize(string $number): string
    {
        return strtoupper((string) preg_replace('/[^A-Za-z0-9]/', '', $number));
    }

    /** Keyed hash used for matching. Without the application key the hash cannot be reproduced. */
    public static function hashFor(string $number): string
    {
        return hash_hmac('sha256', self::normalize($number), (string) config('app.key'));
    }

    /** The existing player with this identity number, or null. */
    public function findByNumber(string $number): ?Player
    {
        $normalized = self::normalize($number);

        if ($normalized === '') {
            return null;
        }

        return Player::query()->where('identity_hash', self::hashFor($normalized))->first();
    }
}
