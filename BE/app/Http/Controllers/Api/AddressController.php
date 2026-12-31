<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\UserAddress;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AddressController extends Controller
{
    /**
     * List saved shipping addresses for the authenticated user.
     */
    public function index(Request $request): JsonResponse
    {
        $addresses = $request->user()
            ->addresses()
            ->orderByDesc('is_default')
            ->orderBy('id')
            ->get();

        return response()->json([
            'data' => $addresses->map(fn (UserAddress $address): array => $this->formatAddress($address))->values()->all(),
        ]);
    }

    /**
     * Store a new shipping address for the authenticated user.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'recipient_name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:20'],
            'address_detail' => ['required', 'string', 'max:1000'],
            'is_default' => ['sometimes', 'boolean'],
        ], [
            'recipient_name.required' => 'Vui lòng nhập họ tên người nhận.',
            'phone.required' => 'Vui lòng nhập số điện thoại.',
            'address_detail.required' => 'Vui lòng nhập địa chỉ chi tiết.',
        ]);

        $user = $request->user();

        $address = DB::transaction(function () use ($user, $validated): UserAddress {
            $hasExisting = $user->addresses()->exists();
            $shouldBeDefault = (bool) ($validated['is_default'] ?? false) || ! $hasExisting;

            if ($shouldBeDefault) {
                $user->addresses()->update(['is_default' => false]);
            }

            return $user->addresses()->create([
                'recipient_name' => trim($validated['recipient_name']),
                'phone' => trim($validated['phone']),
                'address_detail' => trim($validated['address_detail']),
                'is_default' => $shouldBeDefault,
            ]);
        });

        return response()->json([
            'message' => 'Đã thêm địa chỉ giao hàng mới.',
            'data' => $this->formatAddress($address),
        ], 201);
    }

    /**
     * Update an existing shipping address belonging to the authenticated user.
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $address = $this->findOwnedAddress($request, $id);
        if ($address instanceof JsonResponse) {
            return $address;
        }

        $validated = $request->validate([
            'recipient_name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:20'],
            'address_detail' => ['required', 'string', 'max:1000'],
            'is_default' => ['sometimes', 'boolean'],
        ], [
            'recipient_name.required' => 'Vui lòng nhập họ tên người nhận.',
            'phone.required' => 'Vui lòng nhập số điện thoại.',
            'address_detail.required' => 'Vui lòng nhập địa chỉ chi tiết.',
        ]);

        $user = $request->user();

        DB::transaction(function () use ($user, $address, $validated): void {
            $isDefault = array_key_exists('is_default', $validated)
                ? (bool) $validated['is_default']
                : (bool) $address->is_default;

            if ($isDefault) {
                $user->addresses()->where('id', '!=', $address->id)->update(['is_default' => false]);
            } elseif (! $user->addresses()->where('id', '!=', $address->id)->where('is_default', true)->exists()) {
                $isDefault = true;
            }

            $address->update([
                'recipient_name' => trim($validated['recipient_name']),
                'phone' => trim($validated['phone']),
                'address_detail' => trim($validated['address_detail']),
                'is_default' => $isDefault,
            ]);
        });

        return response()->json([
            'message' => 'Đã cập nhật địa chỉ giao hàng.',
            'data' => $this->formatAddress($address->fresh()),
        ]);
    }

    /**
     * Delete a shipping address and promote another address if default was removed.
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        $address = $this->findOwnedAddress($request, $id);
        if ($address instanceof JsonResponse) {
            return $address;
        }

        $user = $request->user();

        DB::transaction(function () use ($user, $address): void {
            $wasDefault = (bool) $address->is_default;
            $address->delete();

            if ($wasDefault) {
                $nextAddress = $user->addresses()->orderBy('id')->first();
                if ($nextAddress) {
                    $nextAddress->update(['is_default' => true]);
                }
            }
        });

        return response()->json([
            'message' => 'Đã xóa địa chỉ giao hàng.',
        ]);
    }

    /**
     * Set an address as the default shipping address.
     */
    public function setDefault(Request $request, int $id): JsonResponse
    {
        $address = $this->findOwnedAddress($request, $id);
        if ($address instanceof JsonResponse) {
            return $address;
        }

        $user = $request->user();

        DB::transaction(function () use ($user, $address): void {
            $user->addresses()->where('id', '!=', $address->id)->update(['is_default' => false]);
            $address->update(['is_default' => true]);
        });

        return response()->json([
            'message' => 'Đã đặt làm địa chỉ mặc định.',
            'data' => $this->formatAddress($address->fresh()),
        ]);
    }

    private function findOwnedAddress(Request $request, int $id): UserAddress|JsonResponse
    {
        $address = UserAddress::query()->find($id);
        if (! $address) {
            return response()->json([
                'message' => 'Không tìm thấy địa chỉ.',
            ], 404);
        }

        if ($address->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Bạn không có quyền thao tác trên địa chỉ này.',
            ], 403);
        }

        return $address;
    }

    /**
     * @return array<string, mixed>
     */
    private function formatAddress(UserAddress $address): array
    {
        return [
            'id' => $address->id,
            'recipient_name' => $address->recipient_name,
            'phone' => $address->phone,
            'address_detail' => $address->address_detail,
            'is_default' => (bool) $address->is_default,
        ];
    }
}
