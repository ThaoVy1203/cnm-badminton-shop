<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Coupon;
use App\Models\ProductVariant;
use App\Models\StoreSetting;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CartService
{
    private const FREE_SHIPPING_THRESHOLD = 1000000;

    private const DEFAULT_SHIPPING_FEE = 30000;

    private function checkStock(ProductVariant $variant, int $quantity): void
    {
        if (! $variant->is_active || ! $variant->product->is_active || $quantity > $variant->stock_quantity) {
            throw ValidationException::withMessages(['items' => "Sản phẩm {$variant->sku} ngừng bán hoặc không đủ hàng."]);
        }
    }

    /** @param array<int, array{product_variant_id:int, quantity:int}> $items */
    public function add(User $user, array $items): void
    {
        DB::transaction(function () use ($user, $items) {
            $user->cart()->firstOrCreate();
            $cart = $user->cart()->lockForUpdate()->firstOrFail();
            foreach (collect($items)->sortBy('product_variant_id') as $row) {
                $variant = ProductVariant::with('product')->lockForUpdate()->findOrFail($row['product_variant_id']);
                $item = $cart->items()->firstOrNew(['product_variant_id' => $variant->id]);
                $quantity = (int) $item->quantity + $row['quantity'];
                $this->checkStock($variant, $quantity);
                $item->quantity = $quantity;
                $item->is_selected = true;
                $item->save();
            }
        }, 3);
    }

    /** @param list<int> $ids */
    public function select(User $user, array $ids): void
    {
        DB::transaction(function () use ($user, $ids) {
            $cart = $user->cart()->lockForUpdate()->firstOrFail();
            if ($cart->items()->whereKey($ids)->count() !== count($ids)) {
                abort(409, 'Giỏ hàng đã thay đổi. Vui lòng chọn lại sản phẩm.');
            }
            $cart->items()->whereNotIn('id', $ids)->where('is_selected', true)->update(['is_selected' => false]);
            $cart->items()->whereKey($ids)->where('is_selected', false)->update(['is_selected' => true]);
        });
    }

    public function clear(User $user): void
    {
        DB::transaction(function () use ($user) {
            $cart = $user->cart()->lockForUpdate()->first();
            $cart?->items()->delete();
        }, 3);
    }

    public function change(User $user, int $id, ?int $quantity): void
    {
        DB::transaction(function () use ($user, $id, $quantity) {
            $cart = $user->cart()->lockForUpdate()->firstOrFail();
            $item = $cart->items()->findOrFail($id);
            if ($quantity === null) {
                $item->delete();

                return;
            }
            $this->checkStock($item->productVariant, $quantity);
            $item->update(['quantity' => $quantity]);
        });
    }

    public function summary(User $user, ?string $code = null, bool $checkout = false): array
    {
        $cart = Cart::query()
            ->where('user_id', $user->id)
            ->when($checkout, fn ($q) => $q->lockForUpdate())
            ->with([
                'items' => fn ($q) => $q->when($checkout, fn ($q) => $q->where('is_selected', true))->orderBy('id'),
                'items.productVariant' => fn ($q) => $q->orderBy('id')->when($checkout, fn ($q) => $q->lockForUpdate()),
                'items.productVariant.product' => fn ($q) => $q->orderBy('id')->when($checkout, fn ($q) => $q->lockForUpdate()),
                'items.productVariant.color',
                'items.productVariant.size',
                'items.productVariant.product.brand',
                'items.productVariant.product.primaryImage',
                'items.productVariant.product.images' => fn ($q) => $q->orderByDesc('is_primary')->orderBy('id'),
            ])
            ->first();

        return $this->price($cart?->items ?? [], $cart?->id, $code, $checkout);
    }

    public function direct(int $variantId, int $quantity, bool $checkout = false): array
    {
        return $this->explicitItems([['product_variant_id' => $variantId, 'quantity' => $quantity]], null, $checkout);
    }

    public function explicitItems(array $rows, ?string $code, bool $checkout = true): array
    {
        $variants = ProductVariant::query()->orderBy('id')
            ->when($checkout, fn ($q) => $q->lockForUpdate())
            ->with([
                'color', 'size',
                'product' => fn ($q) => $q->when($checkout, fn ($q) => $q->lockForUpdate()),
                'product.brand', 'product.primaryImage', 'product.images',
            ])->findMany(array_column($rows, 'product_variant_id'))->keyBy('id');

        $items = [];
        foreach ($rows as $row) {
            $variant = $variants->get($row['product_variant_id']);
            abort_unless($variant, 404);
            $quantity = $row['quantity'];

            $item = new CartItem(['quantity' => $quantity]);
            $item->is_selected = true;
            $item->setRelation('productVariant', $variant);

            $items[] = $item;
        }

        return $this->price($items, null, $code, true);
    }

    /** @param iterable<CartItem> $lines */
    private function price(iterable $lines, ?int $cartId, ?string $code, bool $checkout): array
    {
        $items = [];
        $totalQty = 0;
        $subtotal = 0;

        foreach ($lines as $cartItem) {
            /** @var CartItem $cartItem */
            $variant = $cartItem->productVariant;
            $product = $variant?->product;

            if (! $variant || ! $product) {
                throw ValidationException::withMessages(['items' => 'Sản phẩm không còn tồn tại.']);
            }

            $unitPrice = $product->sale_price;
            $quantity = (int) $cartItem->quantity;
            if ($checkout) {
                $this->checkStock($variant, $quantity);
            }
            $lineTotal = $unitPrice * $quantity;

            if ($cartItem->is_selected) {
                $totalQty += $quantity;
                $subtotal += $lineTotal;
            }

            $variantParts = array_filter([
                $variant->color?->name,
                $variant->size?->value,
            ]);
            $variantLabel = $variantParts !== [] ? implode(' · ', $variantParts) : 'Tiêu chuẩn';
            $image = $product->primaryImage?->image_url ?? $product->images->first()?->image_url;

            $items[] = [
                'id' => $cartItem->id,
                'is_selected' => $cartItem->is_selected,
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
                'stock_quantity' => $variant->is_active && $product->is_active ? (int) $variant->stock_quantity : 0,
            ];
        }

        $freeShipThreshold = StoreSetting::freeShipThreshold();
        $shippingFee = ($subtotal === 0 || $subtotal >= $freeShipThreshold)
            ? 0
            : self::DEFAULT_SHIPPING_FEE;

        $coupon = null;
        $discount = 0;
        if ($code && $totalQty > 0) {
            $coupon = Coupon::where('code', strtoupper(trim($code)))
                ->when($checkout, fn ($q) => $q->lockForUpdate())->first();
            if (! $coupon?->is_active || $coupon->starts_at?->isFuture() || $coupon->expires_at?->isPast()
                || $subtotal < $coupon->min_order_amount || ($coupon->usage_limit !== null && $coupon->used_count >= $coupon->usage_limit)) {
                throw ValidationException::withMessages(['coupon_code' => 'Mã ưu đãi không áp dụng được cho giỏ hàng này.']);
            }
            $discount = $coupon->discount_type === 'percent'
                ? (int) round($subtotal * $coupon->discount_value / 100)
                : min($subtotal, $coupon->discount_value);
        }

        return [
            'version' => hash('sha256', json_encode([
                collect($items)->where('is_selected', true)->values()->map(fn ($line) => [$line['id'], $line['product_variant_id'], $line['quantity'], $line['unit_price']]),
                $shippingFee, $coupon?->id, $discount,
            ], JSON_THROW_ON_ERROR)),
            'id' => $cartId, 'items' => $items, 'coupon_id' => $coupon?->id,
            'pricing' => [
                'shipping_fee' => self::DEFAULT_SHIPPING_FEE,
                'free_shipping_threshold' => $freeShipThreshold,
                'coupon' => $coupon?->only(['code', 'discount_type', 'discount_value', 'min_order_amount']),
            ],
            'summary' => [
                'total_qty' => $totalQty, 'subtotal' => $subtotal, 'shipping_fee' => $shippingFee,
                'discount' => $discount, 'total' => $subtotal + $shippingFee - $discount,
            ],
        ];
    }
}
