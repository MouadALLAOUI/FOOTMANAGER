<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// A committee invites a team (through its manager) to a tournament.
// Accepting records interest only; official registration stays in tournament_teams.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tournament_invitations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tournament_id')->constrained('tournaments')->cascadeOnDelete();
            $table->foreignId('team_id')->constrained('teams')->cascadeOnDelete();
            $table->foreignId('recipient_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('sender_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('message')->nullable();
            // sent | accepted | declined | cancelled ("viewed" and "expired" are derived)
            $table->string('status', 20)->default('sent');
            $table->timestamp('expires_at')->nullable();
            $table->timestamp('viewed_at')->nullable();
            $table->timestamp('responded_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->unsignedTinyInteger('reminder_count')->default(0);
            $table->timestamp('last_reminded_at')->nullable();
            $table->string('dispatch_status', 20)->nullable();
            $table->timestamps();

            // One invitation row per team and tournament; re-inviting reopens it.
            $table->unique(['tournament_id', 'team_id']);
            $table->index(['recipient_id', 'status']);
            $table->index(['sender_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tournament_invitations');
    }
};
