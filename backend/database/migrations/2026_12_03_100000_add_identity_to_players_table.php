<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Identity of a player (national ID card number), used to recognise the same person
     * across teams and tournaments. The number is stored encrypted; the hash is a keyed
     * HMAC used only for matching. Neither is ever returned by a public endpoint.
     */
    public function up(): void
    {
        Schema::table('players', function (Blueprint $table) {
            $table->string('identity_type', 20)->nullable()->after('phone');
            $table->text('identity_number')->nullable()->after('identity_type');
            $table->char('identity_hash', 64)->nullable()->index()->after('identity_number');
        });
    }

    public function down(): void
    {
        Schema::table('players', function (Blueprint $table) {
            $table->dropIndex(['identity_hash']);
            $table->dropColumn(['identity_type', 'identity_number', 'identity_hash']);
        });
    }
};
