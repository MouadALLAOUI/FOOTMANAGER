<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Tournament matches have no match_request_id, so their player rows were all keyed on NULL and overwrote each other.
    public function up(): void
    {
        Schema::table('player_match_stats', function (Blueprint $table) {
            $table->foreignId('football_match_id')->nullable()->after('match_request_id')->constrained('matches')->cascadeOnDelete();
            $table->unique(['user_id', 'football_match_id']);
        });
    }

    public function down(): void
    {
        Schema::table('player_match_stats', function (Blueprint $table) {
            $table->dropUnique(['user_id', 'football_match_id']);
            $table->dropConstrainedForeignId('football_match_id');
        });
    }
};
