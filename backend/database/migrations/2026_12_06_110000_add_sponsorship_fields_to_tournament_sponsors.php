<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Turns a tournament sponsor into an optional sponsorship agreement (spec §3.5).
     * Existing committee-managed sponsors keep working untouched: no advertiser, no period.
     * Rows with an advertiser are created by the admin, shown only inside their period and only
     * while sponsorships_display_enabled is on. The amount is a record, never a payment (is_test).
     */
    public function up(): void
    {
        Schema::table('tournament_sponsors', function (Blueprint $table) {
            $table->foreignId('advertiser_id')->nullable()->after('tournament_id')->constrained('advertisers')->restrictOnDelete();
            $table->dateTime('starts_at')->nullable()->after('order_index');
            $table->dateTime('ends_at')->nullable()->after('starts_at');
            $table->decimal('agreed_amount', 10, 2)->nullable()->after('ends_at');
            $table->string('currency', 3)->default('MAD')->after('agreed_amount');
            $table->string('status', 20)->default('active')->after('currency'); // active | cancelled
            $table->boolean('is_test')->default(true)->after('status');
            $table->text('notes')->nullable()->after('is_test');
            $table->foreignId('created_by')->nullable()->after('notes')->constrained('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('tournament_sponsors', function (Blueprint $table) {
            $table->dropConstrainedForeignId('advertiser_id');
            $table->dropConstrainedForeignId('created_by');
            $table->dropColumn(['starts_at', 'ends_at', 'agreed_amount', 'currency', 'status', 'is_test', 'notes']);
        });
    }
};
