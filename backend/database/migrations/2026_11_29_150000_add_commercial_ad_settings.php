<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** Optional commercial ad shown on the home page; off until the admin enables it. */
    private array $settings = [
        ['key' => 'commercial_ad_enabled', 'type' => 'boolean', 'value' => '0', 'label' => 'تفعيل الإعلان التجاري'],
        ['key' => 'commercial_ad_text', 'type' => 'string', 'value' => null, 'label' => 'نص الإعلان'],
        ['key' => 'commercial_ad_url', 'type' => 'string', 'value' => null, 'label' => 'رابط الإعلان'],
    ];

    public function up(): void
    {
        foreach ($this->settings as $row) {
            DB::table('settings')->updateOrInsert(
                ['key' => $row['key']],
                [
                    'value' => $row['value'],
                    'type' => $row['type'],
                    'group' => 'announcement',
                    'label' => $row['label'],
                    'description' => null,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            );
        }
    }

    public function down(): void
    {
        DB::table('settings')->whereIn('key', array_column($this->settings, 'key'))->delete();
    }
};
