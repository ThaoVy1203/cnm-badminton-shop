<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    /**
     * Login using username or email and issue a Sanctum bearer token.
     */
    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->validated();
        $login = trim($credentials['login']);

        $user = User::query()
            ->where('email', $login)
            ->orWhere('username', $login)
            ->first();

        if (! $user || ! $user->password || ! Hash::check($credentials['password'], $user->password)) {
            return response()->json([
                'message' => 'Tên đăng nhập/email hoặc mật khẩu không chính xác.',
            ], 401);
        }

        if ($user->status === 'locked') {
            return response()->json([
                'message' => 'Tài khoản của bạn đã bị tạm khóa.',
            ], 403);
        }

        $user->forceFill([
            'last_login_at' => now(),
        ])->save();

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Đăng nhập thành công.',
            'token_type' => 'Bearer',
            'token' => $token,
            'user' => $user->toAuthPayload(),
        ]);
    }

    /**
     * Return the currently authenticated user's profile.
     */
    public function me(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if ($user->status === 'locked') {
            return response()->json([
                'message' => 'Tài khoản của bạn đã bị tạm khóa.',
            ], 403);
        }

        return response()->json([
            'user' => $user->toAuthPayload(),
        ]);
    }

    /**
     * Revoke the current Sanctum access token.
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Đăng xuất thành công.',
        ]);
    }
}
