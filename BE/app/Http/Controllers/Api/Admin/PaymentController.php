<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class PaymentController extends Controller
{
    /**
     * List all payments with Stripe/COD summary KPIs and method/status filters.
     */
    public function index(Request $request): JsonResponse
    {
        $allPayments = Payment::query()
            ->with(['order.user'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        $activePayments = $allPayments->filter(
            fn (Payment $p): bool => ! in_array($p->status, ['cancelled', 'failed'], true)
        );

        $stripeTotal = (int) $activePayments
            ->where('method', 'stripe')
            ->where('status', 'succeeded')
            ->sum('amount');

        $codTotal = (int) $activePayments
            ->where('method', 'cod')
            ->whereIn('status', ['pending', 'succeeded'])
            ->sum('amount');

        $pendingOrRefunded = $allPayments->filter(
            fn (Payment $p): bool => in_array($p->status, ['pending', 'refunded'], true)
        );

        $totalTracked = $stripeTotal + $codTotal;

        $kpi = [
            'stripe_total' => $stripeTotal,
            'cod_total' => $codTotal,
            'pending_or_refunded_total' => (int) $pendingOrRefunded->sum('amount'),
            'pending_or_refunded_count' => $pendingOrRefunded->count(),
            'stripe_percent' => $totalTracked > 0 ? round(($stripeTotal / $totalTracked) * 100, 1) : 0,
            'cod_percent' => $totalTracked > 0 ? round(($codTotal / $totalTracked) * 100, 1) : 0,
            'total_count' => $allPayments->count(),
        ];

        $method = Str::lower(trim((string) $request->query('method', 'all')));
        $status = Str::lower(trim((string) $request->query('status', 'all')));

        $filtered = $allPayments->filter(function (Payment $payment) use ($method, $status): bool {
            if ($method !== '' && $method !== 'all' && $payment->method !== $method) {
                return false;
            }

            if ($status !== '' && $status !== 'all' && $payment->status !== $status) {
                return false;
            }

            return true;
        });

        return response()->json([
            'data' => $filtered->values()->map(fn (Payment $payment): array => $this->formatPayment($payment))->all(),
            'kpi' => $kpi,
        ]);
    }

    /**
     * Show payment details linked to its order and customer.
     */
    public function show(int $id): JsonResponse
    {
        $payment = Payment::query()
            ->with(['order.user'])
            ->find($id);

        if (! $payment) {
            return response()->json([
                'message' => 'Không tìm thấy giao dịch thanh toán.',
            ], 404);
        }

        return response()->json([
            'data' => $this->formatPayment($payment),
        ]);
    }

    /**
     * Format payment payload for admin reconciliation views.
     *
     * @return array<string, mixed>
     */
    private function formatPayment(Payment $payment): array
    {
        $order = $payment->order;
        $codePrefix = $payment->method === 'stripe' ? 'PAY-STR' : 'PAY-COD';

        return [
            'id' => $payment->id,
            'transaction_code' => sprintf('%s-%04d', $codePrefix, $payment->id),
            'order_id' => $payment->order_id,
            'order_code' => $order?->code,
            'order_status' => $order?->status,
            'customer_name' => $order?->recipient_name ?? $order?->user?->name ?? '—',
            'customer_email' => $order?->recipient_email ?? $order?->user?->email ?? '',
            'customer_phone' => $order?->recipient_phone ?? $order?->user?->phone ?? '',
            'method' => $payment->method,
            'status' => $payment->status,
            'amount' => (int) $payment->amount,
            'paid_at' => $payment->paid_at?->toIso8601String(),
            'created_at' => $payment->created_at?->toIso8601String(),
        ];
    }
}
