<?php

use App\Http\Controllers\Api\AddressController;
use App\Http\Controllers\Api\Admin\CatalogMetaController as AdminCatalogMetaController;
use App\Http\Controllers\Api\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\Admin\CouponController as AdminCouponController;
use App\Http\Controllers\Api\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\Admin\EmailController as AdminEmailController;
use App\Http\Controllers\Api\Admin\NotificationController as AdminNotificationController;
use App\Http\Controllers\Api\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Api\Admin\PaymentController as AdminPaymentController;
use App\Http\Controllers\Api\Admin\ProductController as AdminProductController;
use App\Http\Controllers\Api\Admin\ProductImageController as AdminProductImageController;
use App\Http\Controllers\Api\Admin\ReviewController as AdminReviewController;
use App\Http\Controllers\Api\Admin\SettingController as AdminSettingController;
use App\Http\Controllers\Api\Admin\UserController as AdminUserController;
use App\Http\Controllers\Api\Admin\WarrantyController as AdminWarrantyController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CatalogController;
use App\Http\Controllers\Api\CouponController;
use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\SocialAuthController;
use Illuminate\Support\Facades\Route;

// Public routes
Route::get('/health', HealthController::class);
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:15,1');
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:15,1');
Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:10,1');
Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:10,1');
Route::post('/auth/social/exchange', [SocialAuthController::class, 'exchange'])->middleware('throttle:15,1');
Route::get('/auth/{provider}/redirect', [SocialAuthController::class, 'redirect']);
Route::get('/auth/{provider}/callback', [SocialAuthController::class, 'callback']);

Route::get('/categories', [CatalogController::class, 'categories']);
Route::get('/brands', [CatalogController::class, 'brands']);
Route::get('/products', [CatalogController::class, 'products']);
Route::get('/products/{idOrSlug}', [CatalogController::class, 'productDetail']);
Route::get('/products/{idOrSlug}/reviews', [ReviewController::class, 'indexForProduct']);
Route::get('/reviews/featured', [ReviewController::class, 'featured']);
Route::get('/settings/public', [CatalogController::class, 'storeSettings']);

// Authenticated customer routes
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/me', [AuthController::class, 'updateMe']);
    Route::put('/me/password', [AuthController::class, 'updatePassword']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/cart', [CartController::class, 'show']);
    Route::patch('/cart/selection', [CartController::class, 'select']);
    Route::post('/cart/items', [CartController::class, 'store']);
    Route::patch('/cart/items/{item}', [CartController::class, 'update'])->whereNumber('item');
    Route::delete('/cart/items/{item}', [CartController::class, 'destroy'])->whereNumber('item');

    Route::delete('/cart', [CartController::class, 'clear']);

    Route::post('/coupons/apply', [CouponController::class, 'apply']);
    Route::post('/products/{idOrSlug}/reviews', [ReviewController::class, 'store']);

    Route::get('/orders/preview', [OrderController::class, 'preview']);
    Route::get('/orders', [OrderController::class, 'index']);
    Route::post('/orders', [OrderController::class, 'store']);
    Route::get('/orders/{idOrCode}', [OrderController::class, 'show']);
    Route::post('/orders/{idOrCode}/cancel', [OrderController::class, 'cancel']);

    Route::get('/addresses', [AddressController::class, 'index']);
    Route::post('/addresses', [AddressController::class, 'store']);
    Route::put('/addresses/{id}', [AddressController::class, 'update'])->whereNumber('id');
    Route::delete('/addresses/{id}', [AddressController::class, 'destroy'])->whereNumber('id');
    Route::patch('/addresses/{id}/default', [AddressController::class, 'setDefault'])->whereNumber('id');

    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::patch('/notifications/read-all', [NotificationController::class, 'markAllRead']);
    Route::patch('/notifications/{id}/read', [NotificationController::class, 'markRead'])->whereNumber('id');
    Route::put('/notifications/preferences', [NotificationController::class, 'updatePreferences']);
});

// Admin routes
Route::prefix('admin')->middleware(['auth:sanctum', 'admin'])->group(function () {
    Route::get('/ping', fn () => response()->json(['status' => 'ok']));
    Route::get('/dashboard', [AdminDashboardController::class, 'index']);

    Route::get('/brands', [AdminCatalogMetaController::class, 'brands']);
    Route::get('/colors', [AdminCatalogMetaController::class, 'colors']);
    Route::get('/sizes', [AdminCatalogMetaController::class, 'sizes']);

    Route::get('/products', [AdminProductController::class, 'index']);
    Route::post('/products', [AdminProductController::class, 'store']);
    Route::get('/products/{id}', [AdminProductController::class, 'show'])->whereNumber('id');
    Route::put('/products/{id}', [AdminProductController::class, 'update'])->whereNumber('id');
    Route::delete('/products/{id}', [AdminProductController::class, 'destroy'])->whereNumber('id');
    Route::post('/products/{id}/images', [AdminProductImageController::class, 'store'])->whereNumber('id');
    Route::patch('/products/{id}/images/{imageId}/primary', [AdminProductImageController::class, 'setPrimary'])->whereNumber(['id', 'imageId']);
    Route::delete('/products/{id}/images/{imageId}', [AdminProductImageController::class, 'destroy'])->whereNumber(['id', 'imageId']);
    Route::post('/products/{id}/variants', [AdminProductController::class, 'storeVariant'])->whereNumber('id');
    Route::put('/variants/{variantId}', [AdminProductController::class, 'updateVariant'])->whereNumber('variantId');
    Route::delete('/variants/{variantId}', [AdminProductController::class, 'destroyVariant'])->whereNumber('variantId');

    Route::get('/categories', [AdminCategoryController::class, 'index']);
    Route::post('/categories', [AdminCategoryController::class, 'store']);
    Route::get('/categories/{id}', [AdminCategoryController::class, 'show'])->whereNumber('id');
    Route::put('/categories/{id}', [AdminCategoryController::class, 'update'])->whereNumber('id');
    Route::patch('/categories/{id}/visibility', [AdminCategoryController::class, 'toggleVisibility'])->whereNumber('id');
    Route::delete('/categories/{id}', [AdminCategoryController::class, 'destroy'])->whereNumber('id');
    Route::post('/categories/{id}/subcategories', [AdminCategoryController::class, 'storeSubcategory'])->whereNumber('id');
    Route::put('/subcategories/{id}', [AdminCategoryController::class, 'updateSubcategory'])->whereNumber('id');
    Route::delete('/subcategories/{id}', [AdminCategoryController::class, 'destroySubcategory'])->whereNumber('id');

    Route::get('/warranties', [AdminWarrantyController::class, 'index']);
    Route::get('/warranties/{productId}', [AdminWarrantyController::class, 'show'])->whereNumber('productId');
    Route::put('/warranties/{productId}', [AdminWarrantyController::class, 'update'])->whereNumber('productId');

    Route::get('/orders', [AdminOrderController::class, 'index']);
    Route::get('/orders/{idOrCode}', [AdminOrderController::class, 'show']);
    Route::put('/orders/{idOrCode}', [AdminOrderController::class, 'update']);
    Route::patch('/orders/{idOrCode}/status', [AdminOrderController::class, 'updateStatus']);
    Route::patch('/orders/{idOrCode}/shipping', [AdminOrderController::class, 'updateShipping']);

    Route::get('/users', [AdminUserController::class, 'index']);
    Route::post('/users', [AdminUserController::class, 'store']);
    Route::get('/users/{id}', [AdminUserController::class, 'show'])->whereNumber('id');
    Route::put('/users/{id}', [AdminUserController::class, 'update'])->whereNumber('id');
    Route::patch('/users/{id}/status', [AdminUserController::class, 'updateStatus'])->whereNumber('id');

    Route::get('/payments', [AdminPaymentController::class, 'index']);
    Route::get('/payments/{id}', [AdminPaymentController::class, 'show'])->whereNumber('id');
    Route::patch('/payments/{id}', [AdminPaymentController::class, 'update'])->whereNumber('id');

    Route::get('/reviews', [AdminReviewController::class, 'index']);
    Route::patch('/reviews/{id}/status', [AdminReviewController::class, 'updateStatus'])->whereNumber('id');
    Route::post('/reviews/{id}/reply', [AdminReviewController::class, 'reply'])->whereNumber('id');
    Route::delete('/reviews/{id}', [AdminReviewController::class, 'destroy'])->whereNumber('id');

    Route::get('/emails', [AdminEmailController::class, 'index']);
    Route::patch('/emails/templates/{id}', [AdminEmailController::class, 'toggleTemplate'])->whereNumber('id');
    Route::post('/emails/campaigns', [AdminEmailController::class, 'sendCampaign']);

    Route::get('/settings', [AdminSettingController::class, 'index']);
    Route::put('/settings', [AdminSettingController::class, 'update']);

    Route::get('/coupons', [AdminCouponController::class, 'index']);
    Route::post('/coupons', [AdminCouponController::class, 'store']);
    Route::get('/coupons/{id}', [AdminCouponController::class, 'show'])->whereNumber('id');
    Route::put('/coupons/{id}', [AdminCouponController::class, 'update'])->whereNumber('id');
    Route::patch('/coupons/{id}/status', [AdminCouponController::class, 'updateStatus'])->whereNumber('id');
    Route::delete('/coupons/{id}', [AdminCouponController::class, 'destroy'])->whereNumber('id');

    Route::get('/notifications', [AdminNotificationController::class, 'index']);
    Route::patch('/notifications/read-all', [AdminNotificationController::class, 'markAllRead']);
    Route::patch('/notifications/{id}/read', [AdminNotificationController::class, 'markRead'])->whereNumber('id');
    Route::delete('/notifications/{id}', [AdminNotificationController::class, 'destroy'])->whereNumber('id');
});
