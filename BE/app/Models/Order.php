<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'user_id',
    'stock_reserved',
    'coupon_id',
    'recipient_name',
    'recipient_phone',
    'recipient_email',
    'shipping_address',
    'subtotal',
    'shipping_fee',
    'discount_amount',
    'total_amount',
    'status',
    'carrier',
    'tracking_code',
    'estimated_delivery_date',
    'customer_note',
    'admin_note',
    'cancel_reason',
    'placed_at',
    'delivered_at',
    'cancelled_at',
])]
class Order extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'stock_reserved' => 'boolean',
            'subtotal' => 'integer',
            'shipping_fee' => 'integer',
            'discount_amount' => 'integer',
            'total_amount' => 'integer',
            'estimated_delivery_date' => 'date',
            'placed_at' => 'datetime',
            'delivered_at' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    /**
     * Formatted display code derived from auto-increment id (e.g. GM-0001).
     */
    protected function code(): Attribute
    {
        return Attribute::get(
            fn (): ?string => $this->id ? sprintf('GM-%04d', $this->id) : null
        );
    }

    /**
     * Get the customer who placed this order.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the coupon applied to this order (nullable).
     */
    public function coupon(): BelongsTo
    {
        return $this->belongsTo(Coupon::class);
    }

    /**
     * Get all line items in this order.
     */
    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    /**
     * Get timeline progress steps for this order.
     */
    public function timelines(): HasMany
    {
        return $this->hasMany(OrderTimeline::class);
    }

    /**
     * Get all payment attempts for this order.
     */
    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    /**
     * Get the latest payment record for this order.
     */
    public function latestPayment(): HasOne
    {
        return $this->hasOne(Payment::class)->latestOfMany();
    }
}
