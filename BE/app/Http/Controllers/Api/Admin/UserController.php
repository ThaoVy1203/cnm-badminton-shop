<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class UserController extends Controller
{
    /**
     * List customer accounts with order/spending metrics and KPIs.
     */
    public function index(Request $request): JsonResponse
    {
        $allCustomers = User::query()
            ->where('role', 'customer')
            ->with(['defaultAddress', 'addresses'])
            ->withCount('orders')
            ->withSum(
                ['orders as total_spent' => fn ($q) => $q->where('status', '!=', 'cancelled')],
                'total_amount',
            )
            ->orderBy('id')
            ->get();

        $kpi = [
            'total_customers' => $allCustomers->count(),
            'active_customers' => $allCustomers->where('status', 'active')->count(),
            'locked_customers' => $allCustomers->where('status', 'locked')->count(),
            'total_orders' => Order::query()->count(),
        ];

        $search = Str::lower(trim((string) $request->query('search', '')));
        $status = Str::lower(trim((string) $request->query('status', 'all')));

        $filtered = $allCustomers->filter(function (User $user) use ($search, $status): bool {
            if ($status !== '' && $status !== 'all' && $user->status !== $status) {
                return false;
            }

            if ($search !== '') {
                $normalizedPhone = str_replace(' ', '', (string) $user->phone);
                $normalizedSearch = str_replace(' ', '', $search);

                $matches = str_contains(Str::lower($user->name), $search)
                    || str_contains(Str::lower($user->email), $search)
                    || str_contains(Str::lower((string) $user->code), $search)
                    || str_contains(Str::lower($normalizedPhone), $normalizedSearch);

                if (! $matches) {
                    return false;
                }
            }

            return true;
        });

        return response()->json([
            'data' => $filtered->values()->map(fn (User $user): array => $this->formatUser($user))->all(),
            'kpi' => $kpi,
        ]);
    }

    /**
     * Show detailed customer profile with addresses and purchase stats.
     */
    public function show(int $id): JsonResponse
    {
        $user = User::query()
            ->with(['defaultAddress', 'addresses'])
            ->withCount('orders')
            ->withSum(
                ['orders as total_spent' => fn ($q) => $q->where('status', '!=', 'cancelled')],
                'total_amount',
            )
            ->find($id);

        if (! $user) {
            return response()->json([
                'message' => 'Không tìm thấy khách hàng.',
            ], 404);
        }

        return response()->json([
            'data' => $this->formatUser($user),
        ]);
    }

    /**
     * Format user payload for admin customer management views.
     *
     * @return array<string, mixed>
     */
    private function formatUser(User $user): array
    {
        $defaultAddress = $user->defaultAddress ?? $user->addresses->first();

        return [
            'id' => $user->id,
            'code' => $user->code,
            'name' => $user->name,
            'username' => $user->username,
            'email' => $user->email,
            'phone' => $user->phone,
            'dob' => $user->dob?->format('Y-m-d'),
            'gender' => $user->gender,
            'role' => $user->role,
            'status' => $user->status,
            'provider' => $user->provider,
            'orders_count' => (int) ($user->orders_count ?? 0),
            'total_spent' => (int) ($user->total_spent ?? 0),
            'default_address' => $defaultAddress?->address_detail,
            'addresses' => $user->addresses->map(fn ($addr): array => [
                'id' => $addr->id,
                'recipient_name' => $addr->recipient_name,
                'phone' => $addr->phone,
                'address_detail' => $addr->address_detail,
                'is_default' => (bool) $addr->is_default,
            ])->values()->all(),
            'created_at' => $user->created_at?->toIso8601String(),
            'last_login_at' => $user->last_login_at?->toIso8601String(),
        ];
    }
}
