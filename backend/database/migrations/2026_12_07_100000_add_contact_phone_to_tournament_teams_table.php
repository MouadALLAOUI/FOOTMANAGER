<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Phone of whoever answers for a team the committee registered itself. Private to that tournament's committee. */
    public function up(): void
    {
        Schema::table('tournament_teams', function (Blueprint $table) {
            $table->string('contact_phone', 30)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('tournament_teams', function (Blueprint $table) {
            $table->dropColumn('contact_phone');
        });
    }
};
