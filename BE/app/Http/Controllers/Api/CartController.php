<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\ProductVariant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CartController extends Controller
{
    private const FREE_SHIPPING_THRESHOLD = 1000000;

    private const DEFAULT_SHIPPING_FEE = 30000;

    /**
     * Return the authenticated user's cart items and calculated totals.
     */
    public function show(Request $request): JsonResponse
    {
        $cart = $this->loadUserCart($request->user()->id);

        return response()->json([
            'data' => $this->buildCartPayload($cart),
        ]);
    }

    /**
     * Add a product variant to the authenticated user's cart.
     */
    public function addItem(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ], [
            'product_variant_id.required' => 'Vui lòng chọn phân loại sản phẩm.',
            'product_variant_id.exists' => 'Phân loại sản phẩm không tồn tại.',
            'quantity.required' => 'Vui lòng nhập số lượng.',
            'quantity.min' => 'Số lượng tối thiểu là 1.',
        ]);

        $variant = ProductVariant::query()
            ->with('product')
            ->find($validated['product_variant_id']);

        if (! $variant || ! $variant->is_active || ! $variant->product || ! $variant->product->is_active) {
            return response()->json([
                'message' => 'Sản phẩm hoặc phân loại này hiện không mở bán.',
            ], 422);
        }

        if ($variant->stock_quantity <= 0) {
            return response()->json([
                'message' => 'Sản phẩm đã tạm hết hàng.',
            ], 422);
        }

        $userId = $request->user()->id;
        $requestedQty = (int) $validated['quantity'];

        $cart = DB::transaction(function () use ($userId, $variant, $requestedQty): Cart|JsonResponse {
            $cart = Cart::firstOrCreate(['user_id' => $userId]);

            $existing = CartItem::query()
                ->where('cart_id', $cart->id)
                ->where('product_variant_id', $variant->id)
                ->first();

            $nextQty = ($existing?->quantity ?? 0) + $requestedQty;

            if ($nextQty > (int) $variant->stock_quantity) {
                return response()->json([
                    'message' => "Số lượng vượt quá tồn kho hiện tại ({$variant->stock_quantity} sản phẩm).",
                ], 422);
            }

            if ($existing) {
                $existing->update(['quantity' => $nextQty]);
            } else {
                CartItem::create([
                    'cart_id' => $cart->id,
                    'product_variant_id' => $variant->id,
                    'quantity' => $nextQty,
                ]);
            }

            return $cart;
        });

        if ($cart instanceof JsonResponse) {
            return $cart;
        }

        return response()->json([
            'message' => 'Đã thêm sản phẩm vào giỏ hàng.',
            'data' => $this->buildCartPayload($this->loadUserCart($userId)),
        ], 201);
    }

    /**
     * Update the quantity of a cart item belonging to the authenticated user.
     */
    public function updateItem(Request $request, int $id): JsonResponse
    {
        $cartItem = $this->findOwnedCartItem($request, $id);
        if ($cartItem instanceof JsonResponse) {
            return $cartItem;
        }

        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ], [
            'quantity.required' => 'Vui lòng nhập số lượng.',
            'quantity.min' => 'Số lượng tối thiểu là 1.',
        ]);

        $variant = $cartItem->productVariant;
        if (! $variant || ! $variant->is_active || ! $variant->product?->is_active) {
            return response()->json([
                'message' => 'Sản phẩm này hiện không còn mở bán.',
            ], 422);
        }

        $quantity = (int) $validated['quantity'];
        if ($quantity > (int) $variant->stock_quantity) {
            return response()->json([
                'message' => "Chỉ còn {$variant->stock_quantity} sản phẩm trong kho.",
            ], 422);
        }

        $cartItem->update(['quantity' => $quantity]);

        return response()->json([
            'message' => 'Đã cập nhật số lượng sản phẩm.',
            'data' => $this->buildCartPayload($this->loadUserCart($request->user()->id)),
        ]);
    }

    /**
     * Remove a single item from the authenticated user's cart.
     */
    public function removeItem(Request $request, int $id): JsonResponse
    {
        $cartItem = $this->findOwnedCartItem($request, $id);
        if ($cartItem instanceof JsonResponse) {
            return $cartItem;
        }

        $cartItem->delete();

        return response()->json([
            'message' => 'Đã xóa sản phẩm khỏi giỏ hàng.',
            'data' => $this->buildCartPayload($this->loadUserCart($request->user()->id)),
        ]);
    }

    /**
     * Remove all items from the authenticated user's cart.
     */
    public function clear(Request $request): JsonResponse
    {
        $userId = $request->user()->id;
        $cart = Cart::query()->where('user_id', $userId)->first();

        if ($cart) {
            $cart->items()->delete();
        }

        return response()->json([
            'message' => 'Đã xóa toàn bộ giỏ hàng.',
            'data' => $this->buildCartPayload($this->loadUserCart($userId)),
        ]);
    }

    private function findOwnedCartItem(Request $request, int $id): CartItem|JsonResponse
    {
        $cartItem = CartItem::query()
            ->with(['cart', 'productVariant.product'])
            ->find($id);

        if (! $cartItem) {
            return response()->json([
                'message' => 'Không tìm thấy sản phẩm trong giỏ hàng.',
            ], 404);
        }

        if ($cartItem->cart?->user_id !== $request->user()->id) {
            return response()->json([
                'message' => 'Bạn không có quyền thao tác trên giỏ hàng này.',
            ], 403);
        }

        return $cartItem;
    }

    private function loadUserCart(int $userId): ?Cart
    {
        return Cart::query()
            ->where('user_id', $userId)
            ->with([
                'items' => fn ($q) => $q->orderBy('id'),
                'items.productVariant.color',
                'items.productVariant.size',
                'items.productVariant.product.brand',
                'items.productVariant.product.primaryImage',
                'items.productVariant.product.images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('id'),
            ])
            ->first();
    }

    /**
     * @return array<string, mixed>
     */
    private function buildCartPayload(?Cart $cart): array
    {
        $items = [];
        $totalQty = 0;
        $subtotal = 0;

        if ($cart) {
            foreach ($cart->items as $cartItem) {
                /** @var CartItem $cartItem */
                $variant = $cartItem->productVariant;
                $product = $variant?->product;

                if (! $variant || ! $product) {
                    continue;
                }

                $unitPrice = $product->sale_price;
                $quantity = (int) $cartItem->quantity;
                $lineTotal = $unitPrice * $quantity;

                $totalQty += $quantity;
                $subtotal += $lineTotal;

                $variantParts = array_filter([
                    $variant->color?->name,
                    $variant->size?->value,
                ]);
                $variantLabel = $variantParts !== [] ? implode(' · ', $variantParts) : 'Tiêu chuẩn';
                $image = $product->primaryImage?->image_url ?? $product->images->first()?->image_url;

                $items[] = [
                    'id' => $cartItem->id,
                    'key' => "variant-{$variant->id}",
                    'product_variant_id' => $variant->id,
                    'sku' => $variant->sku,
                    'product_id' => $product->id,
                    'product_slug' => $product->slug,
                    'brand' => $product->brand?->name ?? '',
                    'name' => $product->name,
                    'image_url' => $image,
                    'variant_label' => $variantLabel,
                    'unit_price' => $unitPrice,
                    'original_price' => $product->discount_percent ? (int) $product->price : null,
                    'quantity' => $quantity,
                    'line_total' => $lineTotal,
                    'stock_quantity' => (int) $variant->stock_quantity,
                ];
            }
        }

        $shippingFee = ($subtotal === 0 || $subtotal >= self::FREE_SHIPPING_THRESHOLD)
            ? 0
            : self::DEFAULT_SHIPPING_FEE;

        return [
            'id' => $cart?->id,
            'items' => $items,
            'summary' => [
                'total_qty' => $totalQty,
                'subtotal' => $subtotal,
                'shipping_fee' => $shippingFee,
                'total' => $subtotal + $shippingFee,
            ],
        ];
    }
}
