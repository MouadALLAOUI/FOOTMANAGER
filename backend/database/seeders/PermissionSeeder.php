<?php

namespace Database\Seeders;

use App\Models\Permission;
use Illuminate\Database\Seeder;

class PermissionSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [
            ['slug' => 'users.view', 'name' => 'عرض المستخدمين', 'group' => 'users'],
            ['slug' => 'users.manage', 'name' => 'إدارة المستخدمين', 'group' => 'users'],
            ['slug' => 'users.accounts', 'name' => 'إدارة الحسابات', 'group' => 'users'],
            ['slug' => 'analytics.view', 'name' => 'عرض التحليلات', 'group' => 'analytics'],
            ['slug' => 'settings.view', 'name' => 'عرض الإعدادات', 'group' => 'settings'],
            ['slug' => 'settings.manage', 'name' => 'إدارة الإعدادات', 'group' => 'settings'],
            ['slug' => 'messages.view', 'name' => 'عرض الرسائل', 'group' => 'messages'],
            ['slug' => 'messages.manage', 'name' => 'إدارة الرسائل', 'group' => 'messages'],
            ['slug' => 'moderation.view', 'name' => 'عرض الإشراف', 'group' => 'moderation'],
            ['slug' => 'moderation.manage', 'name' => 'إدارة الإشراف', 'group' => 'moderation'],
            ['slug' => 'facilities.view', 'name' => 'عرض المرافق', 'group' => 'facilities'],
            ['slug' => 'facilities.manage', 'name' => 'إدارة المرافق', 'group' => 'facilities'],
            ['slug' => 'cities.view', 'name' => 'عرض المدن', 'group' => 'cities'],
            ['slug' => 'cities.manage', 'name' => 'إدارة المدن', 'group' => 'cities'],
            ['slug' => 'plans.view', 'name' => 'عرض الخطط', 'group' => 'plans'],
            ['slug' => 'plans.manage', 'name' => 'إدارة الخطط', 'group' => 'plans'],
            ['slug' => 'activity.view', 'name' => 'عرض النشاط', 'group' => 'activity'],
            ['slug' => 'admin.manage', 'name' => 'إدارة المسؤولين', 'group' => 'admin'],
            ['slug' => 'ads.view', 'name' => 'عرض الإعلانات والمعلنين', 'group' => 'ads'],
            ['slug' => 'ads.manage', 'name' => 'إدارة الإعلانات والمعلنين', 'group' => 'ads'],
            ['slug' => 'ads.review', 'name' => 'مراجعة الحملات الإعلانية وقبولها', 'group' => 'ads'],
            ['slug' => 'commissions.view', 'name' => 'عرض العمولات والمحاكاة', 'group' => 'commissions'],
            ['slug' => 'commissions.manage', 'name' => 'إدارة قواعد العمولة', 'group' => 'commissions'],
            ['slug' => 'finance.view', 'name' => 'عرض اللوحة المالية التجريبية', 'group' => 'finance'],
            ['slug' => 'finance.export', 'name' => 'تصدير التقارير المالية', 'group' => 'finance'],
        ];

        foreach ($permissions as $perm) {
            Permission::updateOrCreate(
                ['slug' => $perm['slug']],
                ['name' => $perm['name'], 'group' => $perm['group']]
            );
        }
    }
}
