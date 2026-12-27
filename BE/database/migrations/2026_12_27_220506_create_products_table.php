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
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('subcategory_id')->constrained()->restrictOnDelete();
            $table->foreignId('brand_id')->constrained()->restrictOnDelete();
            $table->string('name');
            $table->string('slug')->unique();
            $table->unsignedBigInteger('price');
            $table->unsignedSmallInteger('discount_percent')->nullable();
            $table->unsignedInteger('sold_count')->default(0);
            $table->unsignedInteger('warranty_months')->nullable();
            $table->text('warranty_note')->nullable();
            $table->text('description')->nullable();
            $table->text('highlight_summary')->nullable();
            $table->jsonb('highlights')->nullable();
            $table->jsonb('specs')->nullable();
            $table->decimal('rating_avg', 2, 1)->default(0.0);
            $table->unsignedInteger('review_count')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index('subcategory_id');
            $table->index('brand_id');
            $table->index('sold_count');
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE products ADD CONSTRAINT products_discount_percent_check CHECK (discount_percent IS NULL OR (discount_percent >= 1 AND discount_percent <= 100))');
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
