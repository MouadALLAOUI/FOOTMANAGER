<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * One ad campaign: an advertiser's creative in one placement for a period (spec §3.3).
     * Stored status is the workflow; "scheduled / active / completed" are derived from the dates of an approved one.
     * is_test defaults to true: nothing here is billed while monetisation is off.
     */
    public function up(): void
    {
        Schema::create('ad_campaigns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('advertiser_id')->constrained('advertisers')->restrictOnDelete();
            $table->foreignId('placement_id')->constrained('ad_placements')->restrictOnDelete();
            $table->string('title', 150);
            $table->string('creative_path')->nullable();
            $table->string('creative_thumbnail_path')->nullable();
            $table->string('creative_alt', 200)->nullable();
            $table->string('target_url', 255)->nullable();
            $table->dateTime('starts_at');
            $table->dateTime('ends_at');
            $table->string('timezone', 40)->default('Africa/Casablanca');
            $table->string('city', 100)->nullable(); // null = every city
            $table->decimal('agreed_price', 10, 2)->nullable();
            $table->string('currency', 3)->default('MAD');
            $table->string('status', 20)->default('draft');
            $table->string('rejection_reason', 500)->nullable();
            $table->text('notes')->nullable();
            $table->boolean('is_test')->default(true);
            $table->unsignedSmallInteger('frequency_cap')->nullable(); // views per user per day, used by delivery (step 6)
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('submitted_at')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamp('paused_at')->nullable();
            $table->timestamp('ended_at')->nullable();
            $table->timestamps();

            $table->index(['placement_id', 'status', 'starts_at', 'ends_at']);
        });

        // Approving is a separate right from editing (spec §8: review before publishing).
        DB::table('permissions')->updateOrInsert(
            ['slug' => 'ads.review'],
            ['name' => 'مراجعة الحملات الإعلانية وقبولها', 'group' => 'ads', 'created_at' => now(), 'updated_at' => now()]
        );
    }

    public function down(): void
    {
        DB::table('permissions')->where('slug', 'ads.review')->delete();
        Schema::dropIfExists('ad_campaigns');
    }
};
