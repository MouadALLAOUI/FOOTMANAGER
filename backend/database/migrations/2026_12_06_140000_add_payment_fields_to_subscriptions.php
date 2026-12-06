<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("ALTER TABLE subscriptions MODIFY status ENUM('active','pending','past_due','expired','cancelled') NOT NULL DEFAULT 'pending'");

        Schema::table('subscriptions', function (Blueprint $table) {
            $table->string('provider', 30)->nullable()->after('billing_interval');
            $table->string('payment_reference', 100)->nullable()->unique()->after('provider');
            $table->boolean('is_test')->default(false)->after('payment_reference');
        });

        // One row per provider notification already handled: a repeated notification is answered, never applied twice.
        Schema::create('payment_events', function (Blueprint $table) {
            $table->id();
            $table->string('provider', 30);
            $table->string('event_id', 100);
            $table->string('type', 50);
            $table->foreignId('subscription_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['provider', 'event_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payment_events');

        Schema::table('subscriptions', function (Blueprint $table) {
            $table->dropColumn(['provider', 'payment_reference', 'is_test']);
        });

        DB::table('subscriptions')->where('status', 'past_due')->update(['status' => 'pending']);
        DB::statement("ALTER TABLE subscriptions MODIFY status ENUM('active','pending','expired','cancelled') NOT NULL DEFAULT 'pending'");
    }
};
