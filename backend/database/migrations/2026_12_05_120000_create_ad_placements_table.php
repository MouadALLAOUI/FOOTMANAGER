<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Ad placements are defined once, here, not in the clients. Keys are fixed (the web and the app ask for a
     * placement by key); everything else, including the price, is editable by the admin.
     * Prices are the spec's planning figures (§10): reference data for tests, never a live offer.
     */
    public function up(): void
    {
        Schema::create('ad_placements', function (Blueprint $table) {
            $table->id();
            $table->string('key', 60)->unique();
            $table->string('name', 120);
            $table->text('description')->nullable();
            $table->string('surface', 10)->default('both'); // web | app | both
            $table->string('page', 120)->nullable();
            $table->string('aspect_ratio', 10)->nullable();
            $table->unsignedSmallInteger('width')->nullable();
            $table->unsignedSmallInteger('height')->nullable();
            $table->boolean('is_active')->default(false);
            $table->decimal('reference_price', 10, 2)->nullable();
            $table->decimal('reference_price_max', 10, 2)->nullable();
            $table->string('price_unit', 20)->nullable(); // week | month | tournament | agreement
            $table->string('currency', 3)->default('MAD');
            $table->unsignedTinyInteger('max_concurrent')->default(1); // >1 = campaigns rotate in this slot
            $table->text('display_rules')->nullable();
            $table->timestamps();
        });

        $now = now();
        $rows = [
            ['HOME_TOP_BANNER', 'بانر أعلى الرئيسية', 'مساحة واضحة وغير مزعجة أعلى الصفحة الرئيسية؛ لا تزاحم المحتوى.', 'both', 'الرئيسية', '4:1', 1200, 300, 99, null, 'week', 1, 'يظهر بوسم «إعلان». لا يغطي أزرار الإجراء أو شريط التنقل. سعر مرجعي بديل: 299 درهماً/شهر.'],
            ['HOME_SECTION_BANNER', 'إعلان بين أقسام الرئيسية', 'يظهر ضمن تدفق محتوى الرئيسية بين الأقسام.', 'both', 'الرئيسية', '3:1', 1080, 360, null, null, null, 2, 'يظهر بوسم «إعلان» ضمن تدفق المحتوى.'],
            ['TOURNAMENT_SPONSOR', 'راعي البطولة', 'شعار واسم الراعي في صفحة البطولة.', 'both', 'صفحة البطولة', '1:1', 400, 400, 300, 600, 'tournament', 6, 'بوسم «برعاية». لا يستبدل شعار البطولة الرسمي ولا يشوّه الشعارات.'],
            ['TOURNAMENT_FEATURED_SPONSOR', 'راعٍ رئيسي مميز', 'تمييز بصري منضبط للراعي الرئيسي.', 'both', 'صفحة البطولة', '3:1', 900, 300, 800, 1500, 'agreement', 1, 'لا يغيّر شعار البطولة الرسمي.'],
            ['VENUE_FEATURED', 'ملعب مميز', 'تمييز ملعب في قوائم الملاعب.', 'both', 'قائمة الملاعب', '16:9', 800, 450, 49, null, 'week', 3, 'وسم «مميز» فقط؛ لا يغيّر الترتيب الطبيعي ولا التقييم.'],
            ['SPORTS_PARTNER', 'شريك رياضي', 'بطاقة تعريفية لشريك رياضي.', 'both', 'الرئيسية / الشركاء', '3:2', 600, 400, 149, null, 'month', 4, 'بوسم «شريك».'],
            ['MATCH_EVENT_SPONSOR', 'راعٍ لحدث مباراة', 'راعٍ مرتبط بحدث داخل المباراة (مثلاً هدف).', 'both', 'مركز المباراة', '4:1', 800, 200, null, null, null, 1, 'لا يُعرض داخل أدوات تسجيل المباراة أو أي تأكيد حاسم.'],
        ];

        foreach ($rows as [$key, $name, $desc, $surface, $page, $aspect, $w, $h, $price, $max, $unit, $concurrent, $rules]) {
            DB::table('ad_placements')->insert([
                'key' => $key, 'name' => $name, 'description' => $desc, 'surface' => $surface, 'page' => $page,
                'aspect_ratio' => $aspect, 'width' => $w, 'height' => $h, 'is_active' => false,
                'reference_price' => $price, 'reference_price_max' => $max, 'price_unit' => $unit, 'currency' => 'MAD',
                'max_concurrent' => $concurrent, 'display_rules' => $rules, 'created_at' => $now, 'updated_at' => $now,
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('ad_placements');
    }
};
