<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * One switch per commercial area, all OFF. Turning one on never touches the free features
     * or the other areas; each change is written to audit_logs by SettingsController.
     */
    private array $settings = [
        ['key' => 'ads_enabled', 'label' => 'تفعيل الإعلانات المباشرة', 'description' => 'عند الإيقاف لا تُعرض أي حملة إعلانية في الموقع أو التطبيق.'],
        ['key' => 'sponsorships_display_enabled', 'label' => 'تفعيل عرض الرعايات التجارية', 'description' => 'عند الإيقاف تبقى الرعايات في الإدارة ولا تُعرض كعرض تجاري.'],
        ['key' => 'commissions_enabled', 'label' => 'تفعيل العمولات', 'description' => 'عند الإيقاف تبقى العمولات محاكاة فقط دون أي خصم.'],
        ['key' => 'payments_enabled', 'label' => 'تفعيل الدفع الإلكتروني', 'description' => 'عند الإيقاف لا يُنشأ أي تحصيل حقيقي.'],
    ];

    public function up(): void
    {
        DB::statement("ALTER TABLE settings MODIFY `group` ENUM('platform','features','rules','announcement','commercial') NOT NULL DEFAULT 'platform'");

        foreach ($this->settings as $row) {
            DB::table('settings')->updateOrInsert(
                ['key' => $row['key']],
                [
                    'value' => '0',
                    'type' => 'boolean',
                    'group' => 'commercial',
                    'label' => $row['label'],
                    'description' => $row['description'],
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            );
        }
    }

    public function down(): void
    {
        DB::table('settings')->whereIn('key', array_column($this->settings, 'key'))->delete();
        DB::statement("ALTER TABLE settings MODIFY `group` ENUM('platform','features','rules','announcement') NOT NULL DEFAULT 'platform'");
    }
};
