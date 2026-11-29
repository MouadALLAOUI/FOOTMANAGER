<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Social links the admin can set from the platform settings page.
     * Existing keys (facebook_url, instagram_url, whatsapp_number) are kept as they are.
     */
    private array $settings = [
        ['key' => 'tiktok_url', 'label' => 'رابط تيك توك'],
        ['key' => 'youtube_url', 'label' => 'رابط يوتيوب'],
    ];

    public function up(): void
    {
        foreach ($this->settings as $row) {
            DB::table('settings')->updateOrInsert(
                ['key' => $row['key']],
                [
                    'value' => null,
                    'type' => 'string',
                    'group' => 'platform',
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
