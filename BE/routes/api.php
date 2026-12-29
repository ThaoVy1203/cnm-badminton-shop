<?php

use App\Http\Controllers\Api\AddressController;
use App\Http\Controllers\Api\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Api\Admin\PaymentController as AdminPaymentController;
use App\Http\Controllers\Api\Admin\ProductController as AdminProductController;
use App\Http\Controllers\Api\Admin\UserController as AdminUserController;
use App\Http\Controllers\Api\Admin\WarrantyController as AdminWarrantyController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CatalogController;
use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\SocialAuthController;
use Illuminate\Support\Facades\Route;

// Public routes
Route::get('/health', HealthController::class);
Route::post('/login', [AuthController::class, 'login']);
Route::post('/auth/social/exchange', [SocialAuthController::class, 'exchange']);
Route::get('/auth/{provider}/redirect', [SocialAuthController::class, 'redirect']);
Route::get('/auth/{provider}/callback', [SocialAuthController::class, 'callback']);

Route::get('/categories', [CatalogController::class, 'categories']);
Route::get('/brands', [CatalogController::class, 'brands']);
Route::get('/products', [CatalogController::class, 'products']);
Route::get('/products/{idOrSlug}', [CatalogController::class, 'productDetail']);

// Authenticated customer routes
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/cart', [CartController::class, 'show']);
    Route::patch('/cart/selection', [CartController::class, 'select']);
    Route::post('/cart/items', [CartController::class, 'store']);
    Route::patch('/cart/items/{item}', [CartController::class, 'update'])->whereNumber('item');
    Route::delete('/cart/items/{item}', [CartController::class, 'destroy'])->whereNumber('item');

    Route::get('/orders/preview', [OrderController::class, 'preview']);
    Route::post('/orders', [OrderController::class, 'store']);
    Route::post('/orders/{idOrCode}/cancel', [OrderController::class, 'cancel']);
    Route::get('/orders', [OrderController::class, 'index']);
    Route::get('/orders/{idOrCode}', [OrderController::class, 'show']);
    Route::get('/addresses', [AddressController::class, 'index']);
});

// Admin routes
Route::prefix('admin')->middleware(['auth:sanctum', 'admin'])->group(function () {
    Route::get('/ping', fn () => response()->json(['status' => 'ok']));
    Route::get('/dashboard', [AdminDashboardController::class, 'index']);

    Route::get('/products', [AdminProductController::class, 'index']);
    Route::get('/products/{id}', [AdminProductController::class, 'show'])->whereNumber('id');

    Route::get('/categories', [AdminCategoryController::class, 'index']);
    Route::get('/categories/{id}', [AdminCategoryController::class, 'show'])->whereNumber('id');

    Route::get('/warranties', [AdminWarrantyController::class, 'index']);
    Route::get('/warranties/{productId}', [AdminWarrantyController::class, 'show'])->whereNumber('productId');

    Route::get('/orders', [AdminOrderController::class, 'index']);
    Route::get('/orders/{idOrCode}', [AdminOrderController::class, 'show']);

    Route::get('/users', [AdminUserController::class, 'index']);
    Route::get('/users/{id}', [AdminUserController::class, 'show'])->whereNumber('id');

    Route::get('/payments', [AdminPaymentController::class, 'index']);
    Route::get('/payments/{id}', [AdminPaymentController::class, 'show'])->whereNumber('id');
});
