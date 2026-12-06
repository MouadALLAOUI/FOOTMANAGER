<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AuditLog extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = [
        'actor_id', 'action', 'method', 'path', 'subject_type', 'subject_id', 'before', 'after', 'ip', 'user_agent',
    ];

    protected $casts = [
        'before' => 'array',
        'after' => 'array',
        'created_at' => 'datetime',
    ];

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }

    /** Write one entry for the current request's user. Never throws: auditing must not break the action. */
    public static function record(string $action, ?string $subjectType = null, ?int $subjectId = null, ?array $before = null, ?array $after = null): ?self
    {
        $request = request();
        // Tells RecordAdminAudit this request already has its specific entry.
        $request->attributes->set('audit.recorded', true);

        return rescue(fn () => static::create([
            'actor_id' => $request->user()?->id,
            'action' => mb_substr($action, 0, 150),
            'method' => $request->method(),
            'path' => mb_substr($request->path(), 0, 255),
            'subject_type' => $subjectType,
            'subject_id' => $subjectId,
            'before' => $before,
            'after' => $after,
            'ip' => $request->ip(),
            'user_agent' => mb_substr((string) $request->userAgent(), 0, 255),
        ]), null, true);
    }
}
