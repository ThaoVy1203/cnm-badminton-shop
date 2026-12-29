<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\CartService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class CartController extends Controller
{
    public function __construct(private CartService $carts) {}

    public function show(Request $request): JsonResponse
    {
        $request->validate(['coupon_code' => 'nullable|string|max:30']);

        return response()->json(['data' => $this->carts->summary($request->user(), $request->input('coupon_code'))]);
    }

    private function cartResponse(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->carts->summary($request->user())]);
    }

    public function select(Request $request): JsonResponse
    {
        $data = $request->validate([
            'coupon_code' => 'nullable|string|max:30',
            'item_ids' => 'present|array|list',
            'item_ids.*' => 'integer|min:1|distinct',
        ]);
        $this->carts->select($request->user(), $data['item_ids']);

        try {
            $cart = $this->carts->summary($request->user(), $data['coupon_code'] ?? null);
        } catch (ValidationException $error) {
            if (! isset($error->errors()['coupon_code'])) {
                throw $error;
            }

            return $this->cartResponse($request);
        }

        return response()->json(['data' => $cart]);
    }

    public function store(Request $request): JsonResponse
    {
        $single = $request->missing('items');
        if ($single) {
            $request->merge(['items' => [$request->only('product_variant_id', 'quantity')]]);
        }
        $data = $request->validate([
            'items' => 'required|array|min:1|max:100',
            'items.*.product_variant_id' => 'required|integer|min:1|distinct',
            'items.*.quantity' => 'required|integer|min:1|max:2147483647',
        ]);
        $this->carts->add($request->user(), $data['items']);

        return $this->cartResponse($request)->setStatusCode($single ? 201 : 200);
    }

    public function clear(Request $request): JsonResponse
    {
        $this->carts->clear($request->user());

        return $this->cartResponse($request);
    }

    public function update(Request $request, int $item): JsonResponse
    {
        $data = $request->validate(['quantity' => 'required|integer|min:1|max:2147483647']);
        $this->carts->change($request->user(), $item, $data['quantity']);

        return $this->cartResponse($request);
    }

    public function destroy(Request $request, int $item): JsonResponse
    {
        $this->carts->change($request->user(), $item, null);

        return $this->cartResponse($request);
    }
}
