<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Whether the knockout stage includes the third-place (placement) match.
     * On by default so existing tournaments keep their current behaviour.
     */
    public function up(): void
    {
        if (Schema::hasColumn('tournaments', 'third_place_enabled')) {
            return;
        }

        Schema::table('tournaments', function (Blueprint $table) {
            $table->boolean('third_place_enabled')->default(true)->after('foul_rules_enabled');
        });
    }

    public function down(): void
    {
        if (! Schema::hasColumn('tournaments', 'third_place_enabled')) {
            return;
        }

        Schema::table('tournaments', function (Blueprint $table) {
            $table->dropColumn('third_place_enabled');
        });
    }
};
