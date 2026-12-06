<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** Finance is separate from general admin and from ads (spec §8). Exporting money data is its own right. */
    private array $permissions = [
        ['slug' => 'finance.view', 'name' => 'عرض اللوحة المالية التجريبية', 'group' => 'finance'],
        ['slug' => 'finance.export', 'name' => 'تصدير التقارير المالية', 'group' => 'finance'],
    ];

    public function up(): void
    {
        foreach ($this->permissions as $p) {
            DB::table('permissions')->updateOrInsert(['slug' => $p['slug']], $p + ['created_at' => now(), 'updated_at' => now()]);
        }
    }

    public function down(): void
    {
        DB::table('permissions')->whereIn('slug', array_column($this->permissions, 'slug'))->delete();
    }
};
