<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'user_id',
    'category',
    'title',
    'body',
    'target_order_code',
    'target_product_id',
    'is_read',
    'read_at',
])]
class UserNotification extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_read' => 'boolean',
            'read_at' => 'datetime',
            'target_product_id' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Create a customer notification if the user has not disabled that notification category.
     */
    public static function notifyUser(
        ?int $userId,
        string $category,
        string $title,
        string $body,
        ?string $targetOrderCode = null,
        ?int $targetProductId = null,
    ): ?self {
        if (! $userId) {
            return null;
        }

        $prefs = UserNotificationPreference::query()->where('user_id', $userId)->first();
        if ($prefs) {
            if ($category === 'orders' && ! $prefs->order_status) {
                return null;
            }
            if ($category === 'payment' && ! $prefs->payment_confirm) {
                return null;
            }
        }

        return self::query()->create([
            'user_id' => $userId,
            'category' => $category,
            'title' => $title,
            'body' => $body,
            'target_order_code' => $targetOrderCode,
            'target_product_id' => $targetProductId,
            'is_read' => false,
            'read_at' => null,
        ]);
    }
}
