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
