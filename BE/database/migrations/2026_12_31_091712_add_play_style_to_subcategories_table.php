<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('subcategories', function (Blueprint $table) {
            $table->string('play_style', 16)->nullable();
        });

        foreach ([
            'vot-thien-cong' => 'attack',
            'vot-thien-thu' => 'defense',
            'cong-thu-toan-dien' => 'balanced',
        ] as $slug => $style) {
            DB::table('subcategories')->where('slug', $slug)->update(['play_style' => $style]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('subcategories', function (Blueprint $table) {
            $table->dropColumn('play_style');
        });
    }
};
