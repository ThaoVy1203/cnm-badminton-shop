<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    /**
     * Return KPI cards, 12-month revenue series, top selling products, and recent orders.
     */
    public function index(Request $request): JsonResponse
    {
        $yearParam = $request->query('year');
        $currentYear = (int) now()->year;
        $year = is_numeric($yearParam) ? (int) $yearParam : $currentYear;

        $orderYears = Order::query()
            ->whereNotNull('placed_at')
            ->pluck('placed_at')
            ->map(fn ($date): int => (int) $date->year)
            ->all();

        $availableYears = array_values(array_unique(array_merge([$currentYear, $year], $orderYears)));
        rsort($availableYears);

        $totalProducts = Product::query()->count();
        $activeProducts = Product::query()->where('is_active', true)->count();

        $totalCustomers = User::query()->where('role', 'customer')->count();
        $lockedCustomers = User::query()->where('role', 'customer')->where('status', 'locked')->count();

        $totalOrders = Order::query()->count();
        $pendingOrders = Order::query()->where('status', 'pending')->count();

        $yearOrders = Order::query()
            ->where('status', '!=', 'cancelled')
            ->whereBetween('placed_at', [
                sprintf('%04d-01-01 00:00:00', $year),
                sprintf('%04d-12-31 23:59:59', $year),
            ])
            ->get(['id', 'placed_at', 'total_amount']);

        $monthlyTotals = array_fill(1, 12, 0);
        foreach ($yearOrders as $order) {
            if ($order->placed_at) {
                $month = (int) $order->placed_at->month;
                $monthlyTotals[$month] += (int) $order->total_amount;
            }
        }

        $maxMonthRevenue = max($monthlyTotals) ?: 0;
        $currentMonth = (int) now()->month;
        $totalRevenue = array_sum($monthlyTotals);
        $currentMonthRevenue = $monthlyTotals[$currentMonth] ?? 0;

        $monthlyRevenue = [];
        for ($month = 1; $month <= 12; $month++) {
            $rev = $monthlyTotals[$month];
            $percent = $maxMonthRevenue > 0
                ? (int) max(6, round(($rev / $maxMonthRevenue) * 100))
                : 0;

            $monthlyRevenue[] = [
                'month' => $month,
                'label' => "T{$month}",
                'revenue' => $rev,
                'percent' => $rev > 0 ? $percent : 0,
                'is_current' => $year === $currentYear && $month === $currentMonth,
            ];
        }

        $bestSellingProducts = Product::query()
            ->with(['primaryImage', 'images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('id')])
            ->orderByDesc('sold_count')
            ->orderBy('id')
            ->limit(5)
            ->get()
            ->map(fn (Product $product): array => [
                'id' => $product->id,
                'name' => $product->name,
                'sold_count' => (int) $product->sold_count,
                'revenue' => (int) $product->sold_count * $product->sale_price,
                'image_url' => $product->primaryImage?->image_url ?? $product->images->first()?->image_url,
            ])
            ->values()
            ->all();

        $recentOrders = Order::query()
            ->with(['items', 'latestPayment'])
            ->orderByDesc('placed_at')
            ->orderByDesc('id')
            ->limit(5)
            ->get()
            ->map(function (Order $order): array {
                $firstItem = $order->items->first();
                $extraCount = max(0, $order->items->count() - 1);
                $productSummary = $firstItem
                    ? ($extraCount > 0 ? "{$firstItem->product_name} (+{$extraCount} món)" : $firstItem->product_name)
                    : '—';

                return [
                    'id' => $order->id,
                    'code' => $order->code,
                    'customer_name' => $order->recipient_name,
                    'product_summary' => $productSummary,
                    'payment_method' => $order->latestPayment?->method ?? 'cod',
                    'payment_status' => $order->latestPayment?->status ?? 'pending',
                    'total_amount' => (int) $order->total_amount,
                    'status' => $order->status,
                    'placed_at' => $order->placed_at?->toIso8601String(),
                ];
            })
            ->values()
            ->all();

        return response()->json([
            'data' => [
                'year' => $year,
                'available_years' => $availableYears,
                'current_month' => $currentMonth,
                'kpi' => [
                    'total_products' => $totalProducts,
                    'active_products' => $activeProducts,
                    'total_customers' => $totalCustomers,
                    'locked_customers' => $lockedCustomers,
                    'total_orders' => $totalOrders,
                    'pending_orders' => $pendingOrders,
                    'total_revenue' => $totalRevenue,
                    'current_month_revenue' => $currentMonthRevenue,
                ],
                'monthly_revenue' => $monthlyRevenue,
                'best_selling_products' => $bestSellingProducts,
                'recent_orders' => $recentOrders,
            ],
        ]);
    }
}
