<?php

namespace App\Services\Chatbot;

use Illuminate\Support\Str;

final class SearchCriteria
{
    // Cụm từ cụ thể phải đứng trước từ chung: "quấn cán vợt" là phụ kiện, không phải vợt.
    private const GROUPS = [
        'quan-can' => 'quan can|cuon can|grip|overgrip',
        'day-cuoc' => 'cuoc|day dan|day cang',
        'qua-cau' => 'ong cau|qua cau|trai cau',
        'tui-balo' => 'ba lo|balo|tui dung vot|tui vot',
        'giay-cau-long' => 'giay|shoes?',
        'vot-cau-long' => 'vot|rackets?',
        'thoi-trang' => 'quan ao|trang phuc',
        'ao' => 'ao',
        'quan' => 'quan',
        'phu-kien' => 'phu kien',
    ];

    private const STYLES = [
        'cong-thu-toan-dien' => 'can bang|toan dien|cong thu',
        'vot-thien-cong' => 'thien cong|tan cong|dap cau|smash',
        'vot-thien-thu' => 'thien thu|phong thu|phan tat',
    ];

    public static function normalize(string $text): string
    {
        return Str::squish(preg_replace('/[^a-z0-9]+/', ' ', Str::lower(Str::ascii($text))));
    }

    public static function isComparison(string $text): bool
    {
        return (bool) preg_match('/\b(so sanh|compare|vs|khac nhau|nen chon giua)\b/', self::normalize($text));
    }

    private static function matchGroup(string $text, array $groups): ?string
    {
        foreach ($groups as $slug => $pattern) {
            if (preg_match('/\b(?:'.$pattern.')\b/', $text)) {
                return $slug;
            }
        }

        return null;
    }

    public static function parse(string $message, array $brands): array
    {
        $text = self::normalize($message);
        $group = self::matchGroup($text, self::GROUPS);
        $style = self::matchGroup($text, self::STYLES);
        preg_match('/\b(?:size|co|kich thuoc)\s*(\d{2}|xs|s|m|l|xl|xxl|2xl)\b|\b([2-6])\s*u\b/', $text, $sizes);
        $size = isset($sizes[2]) ? $sizes[2].'u' : ($sizes[1] ?? null);
        // Phân biệt "đến 2 triệu" và màu "đen" trước khi bỏ dấu.
        $colors = self::normalize(preg_replace('/\b(đến|tìm|đó|độ|đồ|đổ|đo|trang phục|trang web|cảm|hông)\b/iu', ' ', $message));
        $colors = preg_replace('/^tim\b|\btim (?=giup|cho|minh|vot|giay|ao|quan|san pham)|\bden (?=\d+\s*(?:tr|k|ngan|nghin)|\d{4})/', '', $colors);
        preg_match('/\b(xanh ngoc|xanh la|xanh duong|xanh|trang|hong|tim|vang|cam|xam|bac|do|den)\b/', $colors, $color);
        $matched = [];
        foreach ($brands as $brand) {
            $alias = str_replace(' ', ' *', self::normalize($brand));
            if ($alias === 'vs' && ! str_contains($text, 'hang vs') && ! str_contains($text, 'quan can')) {
                continue;
            }
            if ($alias !== '' && preg_match('/\b'.$alias.'\b/', $text)) {
                $matched[] = $brand;
            }
        }

        return array_filter([
            'group' => $group,
            'style' => $style,
            'brands' => $matched,
            'size' => $size,
            'color' => $color[1] ?? null,
            'budget' => self::budget($message),
            'discount' => preg_match('/\b(giam gia|khuyen mai|sale)\b/', $text),
            'cheap' => preg_match('/\b(re nhat|gia thap|re hon)\b/', $text),
        ]);
    }

    private static function money(string $amount, string $unit): int
    {
        $factor = match ($unit) {
            'trieu', 'tr' => 1000000,
            'k', 'nghin', 'ngan' => 1000,
            default => 1,
        };
        $number = $factor === 1 ? str_replace(['.', ','], '', $amount) : str_replace(',', '.', $amount);

        return (int) round((float) $number * $factor);
    }

    private static function budget(string $message): ?array
    {
        $text = Str::lower(Str::ascii($message));
        $text = preg_replace('/\b(\d+)\s*tr(?:ieu)?\s*(\d{1,3})\b/', '$1.$2 trieu', $text);
        $amount = '(\d+(?:[.,]\d+)*)\s*(trieu|tr|k|nghin|ngan|vnd|d)?';
        // Với "1 đến 2 triệu", đơn vị ở cuối áp dụng cho cả hai đầu khoảng giá.
        if (preg_match('/\b'.$amount.'\s*(?:den|toi|[-–])\s*'.$amount.'\b/u', $text, $m)
            && (! empty($m[4]) || self::money($m[3], '') >= 1000)) {
            return [self::money($m[1], $m[2] ?: ($m[4] ?? '')), self::money($m[3], $m[4] ?? '')];
        }
        if (preg_match('/\b(duoi|toi da|khong qua|ngan sach|den|tu|tren|it nhat)\s*'.$amount.'\b/', $text, $m)
            && (! empty($m[3]) || (int) str_replace(['.', ','], '', $m[2]) >= 1000)) {
            $price = self::money($m[2], $m[3] ?? '');

            return match ($m[1]) {
                'tu', 'it nhat' => [$price, PHP_INT_MAX],
                'tren' => [$price + 1, PHP_INT_MAX],
                'duoi' => [0, $price - 1],
                default => [0, $price],
            };
        }

        if (preg_match('/\b(\d+(?:[.,]\d+)*)\s*(trieu|tr|k|nghin|ngan|vnd)\b/', $text, $m)) {
            return [0, self::money($m[1], $m[2])];
        }

        return null;
    }
}
