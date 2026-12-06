<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Future commission rules (spec §3.6). Nothing reads them to deduct money: they are only
     * configured and simulated while commissions_enabled is off. At most one rule is active per area.
     */
    public function up(): void
    {
        Schema::create('commission_rules', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120);
            $table->string('applies_to', 30); // booking | tournament_registration | sponsorship
            $table->string('kind', 10); // percent | fixed
            $table->decimal('value', 10, 2);
            $table->decimal('cap', 10, 2)->nullable(); // most one transaction can be charged
            $table->decimal('min_amount', 10, 2)->nullable(); // below this amount no commission is due
            $table->json('cities')->nullable(); // only these cities; empty = all
            $table->json('exempt_user_ids')->nullable(); // accounts that never pay
            $table->date('effective_from')->nullable();
            $table->string('currency', 3)->default('MAD');
            $table->boolean('is_active')->default(false);
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['applies_to', 'is_active']);
        });

        $now = now();
        foreach ([
            ['commissions.view', 'عرض العمولات والمحاكاة'],
            ['commissions.manage', 'إدارة قواعد العمولة'],
        ] as [$slug, $name]) {
            DB::table('permissions')->updateOrInsert(['slug' => $slug], ['name' => $name, 'group' => 'commissions', 'created_at' => $now, 'updated_at' => $now]);
        }
    }

    public function down(): void
    {
        DB::table('permissions')->whereIn('slug', ['commissions.view', 'commissions.manage'])->delete();
        Schema::dropIfExists('commission_rules');
    }
};
