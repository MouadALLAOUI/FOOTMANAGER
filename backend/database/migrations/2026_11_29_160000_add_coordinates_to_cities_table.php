<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Approximate city centres, used only to find the nearest city for a visitor who opts in. */
    private array $coordinates = [
        'casablanca' => [33.5731, -7.5898],
        'rabat' => [34.0209, -6.8416],
        'marrakech' => [31.6295, -7.9811],
        'fes' => [34.0181, -5.0078],
        'tangier' => [35.7595, -5.8340],
        'agadir' => [30.4278, -9.5981],
        'ouarzazate' => [30.9335, -6.9370],
        'errachidia' => [31.9314, -4.4242],
        'tinghir' => [31.5150, -5.5327],
        'meknes' => [33.8935, -5.5473],
        'kenitra' => [34.2610, -6.5802],
        'tetouan' => [35.5711, -5.3722],
        'safi' => [32.2994, -9.2372],
        'el-jadida' => [33.2316, -8.5007],
        'nador' => [35.1681, -2.9335],
        'khouribga' => [32.8811, -6.9063],
        'berrechid' => [33.2657, -7.5870],
        'settat' => [33.0010, -7.6166],
        'khemisset' => [33.8236, -6.0660],
        'beni-mellal' => [32.3373, -6.3498],
        'oujda' => [34.6814, -1.9086],
    ];

    public function up(): void
    {
        Schema::table('cities', function (Blueprint $table) {
            $table->decimal('latitude', 10, 7)->nullable()->after('slug');
            $table->decimal('longitude', 10, 7)->nullable()->after('latitude');
        });

        foreach ($this->coordinates as $slug => [$lat, $lng]) {
            DB::table('cities')->where('slug', $slug)->update(['latitude' => $lat, 'longitude' => $lng]);
        }
    }

    public function down(): void
    {
        Schema::table('cities', function (Blueprint $table) {
            $table->dropColumn(['latitude', 'longitude']);
        });
    }
};
