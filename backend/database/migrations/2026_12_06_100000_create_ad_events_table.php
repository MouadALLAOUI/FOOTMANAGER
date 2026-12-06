<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Ad views and clicks (spec §3.3 tracking). One row per campaign, type, visit session and day:
     * the unique key is the de-duplication, so a reload or a bot loop cannot inflate the numbers.
     * The session id is hashed; no IP or device id is stored.
     */
    public function up(): void
    {
        Schema::create('ad_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained('ad_campaigns')->cascadeOnDelete();
            $table->foreignId('placement_id')->constrained('ad_placements')->cascadeOnDelete();
            $table->string('type', 10); // impression | click
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->char('session_hash', 64);
            $table->string('surface', 5); // web | app
            $table->date('day');
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['campaign_id', 'type', 'session_hash', 'day']);
            $table->index(['campaign_id', 'type', 'day']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ad_events');
    }
};
