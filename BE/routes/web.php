<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/storage/{path}', function (string $path) {
    $cleanPath = ltrim(str_replace('\\', '/', $path), '/');
    if ($cleanPath === '' || str_contains($cleanPath, '..')) {
        abort(404);
    }

    $disk = Storage::disk('public');
    if (! $disk->exists($cleanPath)) {
        abort(404);
    }

    return $disk->response($cleanPath);
})->where('path', '.*');

Route::get('/privacy-policy', function () {
    return response(
        '<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Chính sách bảo mật - Goodminton</title></head>'.
        '<body style="font-family:sans-serif;max-width:720px;margin:40px auto;line-height:1.6;padding:0 16px;">'.
        '<h1>Chính sách bảo mật — Goodminton Shop</h1>'.
        '<p>Ứng dụng Goodminton chỉ thu thập họ tên, email (nếu được cấp quyền) và mã định danh từ Google hoặc Facebook để tạo tài khoản và hỗ trợ xử lý đơn hàng.</p>'.
        '<p>Thông tin cá nhân không được chia sẻ hoặc bán cho bên thứ ba. Mọi yêu cầu hỗ trợ xin liên hệ: goodmintonshop@gmail.com.</p>'.
        '</body></html>',
        200,
        ['Content-Type' => 'text/html; charset=UTF-8']
    );
});

Route::get('/data-deletion', function () {
    return response(
        '<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Hướng dẫn xóa dữ liệu - Goodminton</title></head>'.
        '<body style="font-family:sans-serif;max-width:720px;margin:40px auto;line-height:1.6;padding:0 16px;">'.
        '<h1>Hướng dẫn xóa dữ liệu người dùng — Goodminton Shop</h1>'.
        '<p>Để xóa dữ liệu tài khoản đăng nhập bằng Facebook hoặc Google khỏi hệ thống Goodminton, vui lòng gửi yêu cầu tới email <strong>goodmintonshop@gmail.com</strong> kèm tên đăng nhập hoặc địa chỉ email đã sử dụng.</p>'.
        '<p>Yêu cầu sẽ được xử lý trong vòng 48 giờ làm việc.</p>'.
        '</body></html>',
        200,
        ['Content-Type' => 'text/html; charset=UTF-8']
    );
});
