<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable([
    'type',
    'title',
    'message',
    'target_tab',
    'target_sub_path',
    'is_read',
    'read_at',
])]
class AdminNotification extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_read' => 'boolean',
            'read_at' => 'datetime',
        ];
    }

    /**
     * Create a new unread admin notification entry.
     */
    public static function notify(
        string $type,
        string $title,
        string $message,
        string $targetTab = 'dashboard',
        ?string $targetSubPath = null,
    ): self {
        return self::query()->create([
            'type' => $type,
            'title' => $title,
            'message' => $message,
            'target_tab' => $targetTab,
            'target_sub_path' => $targetSubPath,
            'is_read' => false,
            'read_at' => null,
        ]);
    }
}
