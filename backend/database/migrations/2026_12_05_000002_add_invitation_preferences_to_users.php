<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Managers' consent to receive tournament invitations. Players already have
// player_profiles.recruitment_available, visibility and availability_status,
// which the call-up discovery reuses. Separate from notification preferences:
// muting a notification does not stop invitations, opting out here does.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('accepts_tournament_invitations')->default(true);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('accepts_tournament_invitations');
        });
    }
};
