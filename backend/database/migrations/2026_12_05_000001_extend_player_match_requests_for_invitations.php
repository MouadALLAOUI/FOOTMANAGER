<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Player call-ups reuse player_match_requests (type = invite). These columns add
// the sender, the deadline and the response trail; the status enum is unchanged:
// "viewed" and "expired" are derived from viewed_at and expires_at.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('player_match_requests', function (Blueprint $table) {
            // The note was a 255-char string while validation allowed 1000.
            $table->text('message')->nullable()->change();
            $table->foreignId('invited_by')->nullable()->after('type')->constrained('users')->nullOnDelete();
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('viewed_at')->nullable();
            $table->timestamp('responded_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->unsignedTinyInteger('reminder_count')->default(0);
            $table->timestamp('last_reminded_at')->nullable();
            // notified = in-app record written; not_notified = the recipient muted this type.
            $table->string('dispatch_status', 20)->nullable();

            $table->index(['invited_by', 'created_at']);
            $table->index(['match_request_id', 'type', 'status']);
        });
    }

    public function down(): void
    {
        Schema::table('player_match_requests', function (Blueprint $table) {
            // MySQL keeps the composite index for the foreign key: drop the key first.
            $table->dropForeign(['invited_by']);
            $table->dropIndex(['invited_by', 'created_at']);
            // The composite index also serves the match_request_id foreign key; give it back its own index.
            $table->index('match_request_id');
            $table->dropIndex(['match_request_id', 'type', 'status']);
            $table->dropColumn('invited_by');
            $table->dropColumn([
                'expires_at', 'viewed_at', 'responded_at', 'cancelled_at',
                'reminder_count', 'last_reminded_at', 'dispatch_status',
            ]);
            $table->string('message')->nullable()->change();
        });
    }
};
