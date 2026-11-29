<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Subscriptions stay off until the admin turns them on, so every feature is free
     * in the meantime. Billing gains a per-tournament interval for committee packages.
     */
    public function up(): void
    {
        DB::table('settings')->updateOrInsert(
            ['key' => 'subscriptions_enabled'],
            [
                'value' => '0',
                'type' => 'boolean',
                'group' => 'features',
                'label' => 'تفعيل نظام الاشتراكات',
                'description' => 'عند الإيقاف تصبح كل المميزات متاحة مجاناً لجميع المستخدمين.',
                'created_at' => now(),
                'updated_at' => now(),
            ],
        );

        DB::statement("ALTER TABLE plans MODIFY billing_interval ENUM('monthly','yearly','per_tournament') NOT NULL DEFAULT 'monthly'");
        DB::statement("ALTER TABLE subscriptions MODIFY billing_interval ENUM('monthly','yearly','per_tournament') NOT NULL DEFAULT 'monthly'");
    }

    public function down(): void
    {
        DB::table('subscriptions')->where('billing_interval', 'per_tournament')->update(['billing_interval' => 'monthly']);
        DB::table('plans')->where('billing_interval', 'per_tournament')->update(['billing_interval' => 'monthly']);
        DB::statement("ALTER TABLE plans MODIFY billing_interval ENUM('monthly','yearly') NOT NULL DEFAULT 'monthly'");
        DB::statement("ALTER TABLE subscriptions MODIFY billing_interval ENUM('monthly','yearly') NOT NULL DEFAULT 'monthly'");

        DB::table('settings')->where('key', 'subscriptions_enabled')->delete();
    }
};
