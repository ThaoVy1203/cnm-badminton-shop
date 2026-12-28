<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\CartItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CartController extends Controller
{
    private const FREE_SHIPPING_THRESHOLD = 1000000;

    private const DEFAULT_SHIPPING_FEE = 30000;

    /**
     * Return the authenticated user's cart items and calculated totals.
     */
    public function show(Request $request): JsonResponse
    {
        $cart = Cart::query()
            ->where('user_id', $request->user()->id)
            ->with([
                'items' => fn ($q) => $q->orderBy('id'),
                'items.productVariant.color',
                'items.productVariant.size',
                'items.productVariant.product.brand',
                'items.productVariant.product.primaryImage',
                'items.productVariant.product.images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('id'),
            ])
            ->first();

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

        return response()->json([
            'data' => [
                'id' => $cart?->id,
                'items' => $items,
                'summary' => [
                    'total_qty' => $totalQty,
                    'subtotal' => $subtotal,
                    'shipping_fee' => $shippingFee,
                    'total' => $subtotal + $shippingFee,
                ],
            ],
        ]);
    }
}
