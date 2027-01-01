<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable([
    'key',
    'value',
])]
class StoreSetting extends Model
{
    public const DEFAULT_FREE_SHIP_THRESHOLD = 1000000;

    /**
     * @var array<string, string>
     */
    public const DEFAULTS = [
        'store_name' => 'Goodminton — Badminton Store',
        'hotline' => '19000311',
        'email' => 'goodmintonshop@gmail.com',
        'free_ship_threshold' => '1000000',
        'address' => '48 Cao Thắng, P.Hải Châu, TP.Đà Nẵng',
    ];

    /**
     * Return merged public store settings with safe defaults.
     *
     * @return array<string, int|string>
     */
    public static function publicConfig(): array
    {
        $stored = self::query()
            ->whereIn('key', array_keys(self::DEFAULTS))
            ->pluck('value', 'key')
            ->all();

        $merged = array_merge(self::DEFAULTS, $stored);
        $rawThreshold = preg_replace('/[^\d]/', '', (string) $merged['free_ship_threshold']);

        return [
            'store_name' => (string) $merged['store_name'],
            'hotline' => (string) $merged['hotline'],
            'email' => (string) $merged['email'],
            'free_ship_threshold' => $rawThreshold === '' ? self::DEFAULT_FREE_SHIP_THRESHOLD : (int) $rawThreshold,
            'address' => (string) $merged['address'],
        ];
    }

    /**
     * Return the active free-shipping order threshold in VND.
     */
    public static function freeShipThreshold(): int
    {
        $raw = self::query()
            ->where('key', 'free_ship_threshold')
            ->value('value');

        if ($raw === null) {
            return self::DEFAULT_FREE_SHIP_THRESHOLD;
        }

        $digits = preg_replace('/[^\d]/', '', (string) $raw);

        return $digits === '' ? self::DEFAULT_FREE_SHIP_THRESHOLD : (int) $digits;
    }
}
