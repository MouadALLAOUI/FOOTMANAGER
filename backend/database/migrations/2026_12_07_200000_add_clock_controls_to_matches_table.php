<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('matches', function (Blueprint $table) {
            // set while the clock is stopped; on resume the running half's start moves forward by the gap
            $table->timestamp('clock_paused_at')->nullable()->after('second_half_started_at');
            // null keeps the tournament's own added minutes
            $table->unsignedTinyInteger('first_half_added_minutes')->nullable()->after('clock_paused_at');
            $table->unsignedTinyInteger('second_half_added_minutes')->nullable()->after('first_half_added_minutes');
        });
    }

    public function down(): void
    {
        Schema::table('matches', function (Blueprint $table) {
            $table->dropColumn(['clock_paused_at', 'first_half_added_minutes', 'second_half_added_minutes']);
        });
    }
};
