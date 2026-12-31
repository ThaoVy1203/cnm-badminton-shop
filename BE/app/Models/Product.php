<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'subcategory_id',
    'brand_id',
    'name',
    'slug',
    'price',
    'discount_percent',
    'sold_count',
    'warranty_months',
    'warranty_note',
    'description',
    'highlight_summary',
    'highlights',
    'specs',
    'rating_avg',
    'review_count',
    'is_active',
])]
class Product extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'discount_percent' => 'integer',
            'sold_count' => 'integer',
            'warranty_months' => 'integer',
            'highlights' => 'array',
            'specs' => 'array',
            'rating_avg' => 'float',
            'review_count' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    #[Scope]
    protected function visibleInStore(Builder $query): void
    {
        $query->where('products.is_active', true)
            ->whereHas('subcategory', fn ($sub) => $sub->where('is_visible', true)
                ->whereHas('category', fn ($category) => $category->where('is_visible', true)));
    }

    /**
     * Calculate selling price from original price and optional discount_percent.
     */
    protected function salePrice(): Attribute
    {
        return Attribute::get(function (): int {
            if (! $this->discount_percent) {
                return (int) $this->price;
            }

            return (int) round($this->price * (100 - $this->discount_percent) / 100);
        });
    }

    /**
     * Get the subcategory this product belongs to.
     */
    public function subcategory(): BelongsTo
    {
        return $this->belongsTo(Subcategory::class);
    }

    /**
     * Get the brand this product belongs to.
     */
    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class);
    }

    /**
     * Get all gallery images for this product.
     */
    public function images(): HasMany
    {
        return $this->hasMany(ProductImage::class);
    }

    /**
     * Get the primary image for this product.
     */
    public function primaryImage(): HasOne
    {
        return $this->hasOne(ProductImage::class)->where('is_primary', true);
    }

    /**
     * Get all color/size variants for this product.
     */
    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class);
    }

    /**
     * Get all customer reviews for this product.
     */
    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class);
    }
}
