<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\User;
use App\Support\PaginatesCollection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    use PaginatesCollection;

    /**
     * List customer accounts with order/spending metrics, KPIs, and pagination.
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
                    || str_contains(Str::lower((string) $user->email), $search)
                    || str_contains(Str::lower((string) $user->code), $search)
                    || str_contains(Str::lower($normalizedPhone), $normalizedSearch);

                if (! $matches) {
                    return false;
                }
            }

            return true;
        });

        $paginated = $this->paginateCollection($filtered, $request, 12);

        return response()->json([
            'data' => $paginated['items']->map(fn (User $user): array => $this->formatUser($user))->all(),
            'meta' => $paginated['meta'],
            'kpi' => $kpi,
        ]);
    }

    /**
     * Show detailed customer profile with addresses and purchase stats.
     */
    public function show(int $id): JsonResponse
    {
        $user = $this->loadUserWithMetrics($id);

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
     * Create a new customer account from the admin panel.
     */
    public function store(Request $request): JsonResponse
    {
        $email = is_string($request->input('email')) ? Str::lower(trim($request->input('email'))) : $request->input('email');
        $username = is_string($request->input('username')) ? Str::lower(trim($request->input('username'))) : $request->input('username');

        $request->merge([
            'email' => $email === '' ? null : $email,
            'username' => $username === '' ? null : $username,
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['nullable', 'string', 'min:3', 'max:50', 'regex:/^[a-z0-9_.-]+$/', Rule::unique('users', 'username')],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users', 'email')],
            'phone' => ['nullable', 'string', 'max:20'],
            'dob' => ['nullable', 'date'],
            'gender' => ['nullable', 'string', Rule::in(['male', 'female', 'other'])],
            'password' => ['nullable', 'string', 'min:8'],
            'status' => ['sometimes', 'string', Rule::in(['active', 'locked'])],
            'default_address' => ['nullable', 'string', 'max:1000'],
        ], [
            'name.required' => 'Vui lòng nhập họ và tên.',
            'email.required' => 'Vui lòng nhập địa chỉ email.',
            'email.email' => 'Địa chỉ email không hợp lệ.',
            'email.unique' => 'Email này đã tồn tại.',
            'username.unique' => 'Tên đăng nhập đã tồn tại.',
            'password.min' => 'Mật khẩu tối thiểu 8 ký tự.',
        ]);

        $user = DB::transaction(function () use ($validated): User {
            $generatedUsername = filled($validated['username'] ?? null)
                ? $validated['username']
                : $this->generateUniqueUsername($validated['email']);

            $user = User::create([
                'name' => trim($validated['name']),
                'username' => $generatedUsername,
                'email' => $validated['email'],
                'phone' => filled($validated['phone'] ?? null) ? trim((string) $validated['phone']) : null,
                'dob' => $validated['dob'] ?? null,
                'gender' => $validated['gender'] ?? 'male',
                'password' => filled($validated['password'] ?? null) ? $validated['password'] : Str::random(16),
                'role' => 'customer',
                'status' => $validated['status'] ?? 'active',
            ]);

            $user->forceFill([
                'email_verified_at' => now(),
            ])->save();

            if (filled($validated['default_address'] ?? null)) {
                $user->addresses()->create([
                    'recipient_name' => $user->name,
                    'phone' => $user->phone ?? '',
                    'address_detail' => trim((string) $validated['default_address']),
                    'is_default' => true,
                ]);
            }

            return $user;
        });

        return response()->json([
            'message' => 'Đã thêm khách hàng mới.',
            'data' => $this->formatUser($this->loadUserWithMetrics($user->id)),
        ], 201);
    }

    /**
     * Update an existing customer profile and revoke tokens if locked.
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $user = User::query()->find($id);
        if (! $user) {
            return response()->json([
                'message' => 'Không tìm thấy khách hàng.',
            ], 404);
        }

        $email = is_string($request->input('email')) ? Str::lower(trim($request->input('email'))) : $request->input('email');
        $username = is_string($request->input('username')) ? Str::lower(trim($request->input('username'))) : $request->input('username');

        $request->merge([
            'email' => $email === '' ? null : $email,
            'username' => $username === '' ? null : $username,
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['sometimes', 'string', 'min:3', 'max:50', 'regex:/^[a-z0-9_.-]+$/', Rule::unique('users', 'username')->ignore($user->id)],
            'email' => [
                filled($user->provider) ? 'nullable' : 'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
            'phone' => ['nullable', 'string', 'max:20'],
            'dob' => ['nullable', 'date'],
            'gender' => ['nullable', 'string', Rule::in(['male', 'female', 'other'])],
            'status' => ['sometimes', 'string', Rule::in(['active', 'locked'])],
            'default_address' => ['nullable', 'string', 'max:1000'],
        ], [
            'name.required' => 'Vui lòng nhập họ và tên.',
            'email.required' => 'Vui lòng nhập địa chỉ email.',
            'email.unique' => 'Email này đã được sử dụng.',
            'username.unique' => 'Tên đăng nhập đã được sử dụng.',
        ]);

        DB::transaction(function () use ($user, $validated): void {
            $nextStatus = $validated['status'] ?? $user->status;

            $user->update([
                'name' => trim($validated['name']),
                'username' => $validated['username'] ?? $user->username,
                'email' => array_key_exists('email', $validated) ? $validated['email'] : $user->email,
                'phone' => array_key_exists('phone', $validated)
                    ? (filled($validated['phone']) ? trim((string) $validated['phone']) : null)
                    : $user->phone,
                'dob' => array_key_exists('dob', $validated) ? $validated['dob'] : $user->dob,
                'gender' => $validated['gender'] ?? $user->gender,
                'status' => $nextStatus,
            ]);

            if ($nextStatus === 'locked') {
                $user->tokens()->delete();
            }

            if (array_key_exists('default_address', $validated) && filled($validated['default_address'])) {
                $addressText = trim((string) $validated['default_address']);
                $defaultAddr = $user->defaultAddress()->first() ?? $user->addresses()->first();

                if ($defaultAddr) {
                    $defaultAddr->update([
                        'recipient_name' => $user->name,
                        'phone' => $user->phone ?? $defaultAddr->phone,
                        'address_detail' => $addressText,
                        'is_default' => true,
                    ]);
                } else {
                    $user->addresses()->create([
                        'recipient_name' => $user->name,
                        'phone' => $user->phone ?? '',
                        'address_detail' => $addressText,
                        'is_default' => true,
                    ]);
                }
            }
        });

        return response()->json([
            'message' => 'Đã cập nhật thông tin khách hàng.',
            'data' => $this->formatUser($this->loadUserWithMetrics($user->id)),
        ]);
    }

    /**
     * Lock or unlock a customer account and revoke all active tokens when locked.
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $user = User::query()->find($id);
        if (! $user) {
            return response()->json([
                'message' => 'Không tìm thấy khách hàng.',
            ], 404);
        }

        if ($user->id === $request->user()->id || $user->role === 'admin') {
            return response()->json([
                'message' => 'Không thể thay đổi trạng thái khóa cho tài khoản quản trị viên.',
            ], 422);
        }

        $validated = $request->validate([
            'status' => ['sometimes', 'string', Rule::in(['active', 'locked'])],
        ]);

        $nextStatus = $validated['status'] ?? ($user->status === 'locked' ? 'active' : 'locked');

        DB::transaction(function () use ($user, $nextStatus): void {
            $user->update(['status' => $nextStatus]);
            if ($nextStatus === 'locked') {
                $user->tokens()->delete();
            }
        });

        return response()->json([
            'message' => $nextStatus === 'locked'
                ? 'Đã khóa tài khoản và thu hồi phiên đăng nhập.'
                : 'Đã mở khóa tài khoản khách hàng.',
            'data' => $this->formatUser($this->loadUserWithMetrics($user->id)),
        ]);
    }

    private function loadUserWithMetrics(int $id): ?User
    {
        return User::query()
            ->with(['defaultAddress', 'addresses'])
            ->withCount('orders')
            ->withSum(
                ['orders as total_spent' => fn ($q) => $q->where('status', '!=', 'cancelled')],
                'total_amount',
            )
            ->find($id);
    }

    private function generateUniqueUsername(string $email): string
    {
        $base = Str::lower(Str::ascii(Str::before($email, '@')));
        $base = trim(preg_replace('/[^a-z0-9_]+/', '_', $base) ?? '', '_') ?: 'customer';
        $base = Str::substr($base, 0, 40);
        $candidate = $base;
        $attempt = 0;

        while (User::query()->where('username', $candidate)->exists()) {
            $attempt++;
            $candidate = Str::substr($base, 0, 45)."_{$attempt}";
        }

        return $candidate;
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
