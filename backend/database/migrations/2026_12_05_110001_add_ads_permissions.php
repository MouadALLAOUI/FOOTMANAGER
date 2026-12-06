<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** Ads get their own permissions, separate from general admin and finance (spec §8). */
    private array $permissions = [
        ['slug' => 'ads.view', 'name' => 'عرض الإعلانات والمعلنين', 'group' => 'ads'],
        ['slug' => 'ads.manage', 'name' => 'إدارة الإعلانات والمعلنين', 'group' => 'ads'],
    ];

    public function up(): void
    {
        foreach ($this->permissions as $p) {
            DB::table('permissions')->updateOrInsert(['slug' => $p['slug']], $p + ['created_at' => now(), 'updated_at' => now()]);
        }
    }

    public function down(): void
    {
        // user_permissions rows go with them (cascade).
        DB::table('permissions')->whereIn('slug', array_column($this->permissions, 'slug'))->delete();
    }
};
