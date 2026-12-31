<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Http\Requests\Auth\UpdatePasswordRequest;
use App\Http\Requests\Auth\UpdateProfileRequest;
use App\Models\User;
use App\Services\MailService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;

class AuthController extends Controller
{
    private const OTP_TTL_MINUTES = 15;

    /**
     * Register a new customer account and issue a Sanctum bearer token.
     */
    public function register(RegisterRequest $request, MailService $mail): JsonResponse
    {
        $validated = $request->validated();

        $user = User::create([
            'name' => $validated['name'],
            'username' => $validated['username'],
            'email' => $validated['email'],
            'gender' => $validated['gender'] ?? 'male',
            'password' => $validated['password'],
            'role' => 'customer',
            'status' => 'active',
            'last_login_at' => now(),
        ]);

        $mail->sendEmailVerification($user);

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Đăng ký tài khoản thành công. Vui lòng kiểm tra email để xác nhận tài khoản.',
            'token_type' => 'Bearer',
            'token' => $token,
            'user' => $user->toAuthPayload(),
        ], 201);
    }

    /**
     * Verify a user's email address from the signed token sent via email.
     */
    public function verifyEmail(Request $request, MailService $mail): JsonResponse
    {
        $token = (string) ($request->input('token') ?? $request->query('token') ?? '');
        if (trim($token) === '') {
            return response()->json([
                'status' => 'invalid',
                'message' => 'Thiếu mã xác thực email.',
            ], 422);
        }

        $result = $mail->verifyEmailToken($token);

        return response()->json([
            'status' => $result['status'],
            'message' => $result['message'],
            'user' => $result['user']?->toAuthPayload(),
        ], $result['ok'] ? 200 : 422);
    }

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
     * Update the authenticated user's profile information.
     */
    public function updateMe(UpdateProfileRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();

        $emailChanged = array_key_exists('email', $validated)
            && $validated['email'] !== $user->email;

        $user->fill([
            'name' => $validated['name'],
            'phone' => $validated['phone'] ?? null,
            'email' => $validated['email'] ?? null,
            'dob' => $validated['dob'] ?? null,
            'gender' => $validated['gender'] ?? $user->gender,
        ]);

        if ($emailChanged) {
            $user->email_verified_at = null;
        }

        $user->save();

        return response()->json([
            'message' => 'Đã cập nhật thông tin cá nhân.',
            'user' => $user->toAuthPayload(),
        ]);
    }

    /**
     * Update or set the authenticated user's password.
     */
    public function updatePassword(UpdatePasswordRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();

        if (filled($user->password) && ! Hash::check((string) ($validated['current_password'] ?? ''), $user->password)) {
            return response()->json([
                'message' => 'Mật khẩu hiện tại không chính xác.',
                'errors' => [
                    'current_password' => ['Mật khẩu hiện tại không chính xác.'],
                ],
            ], 422);
        }

        $isInitialSetup = ! filled($user->password);
        $user->forceFill([
            'password' => $validated['password'],
        ])->save();

        return response()->json([
            'message' => $isInitialSetup
                ? 'Đã thiết lập mật khẩu đăng nhập thành công.'
                : 'Đã cập nhật mật khẩu mới thành công.',
            'user' => $user->toAuthPayload(),
        ]);
    }

    /**
     * Generate and dispatch a 6-digit password reset OTP for an account email.
     */
    public function forgotPassword(ForgotPasswordRequest $request, MailService $mail): JsonResponse
    {
        $email = $request->validated('email');

        $user = User::query()
            ->whereRaw('LOWER(email) = ?', [$email])
            ->first();

        if (! $user) {
            return response()->json([
                'message' => 'Không tìm thấy tài khoản tương ứng với email này.',
            ], 404);
        }

        if ($user->status === 'locked') {
            return response()->json([
                'message' => 'Tài khoản của bạn đã bị tạm khóa.',
            ], 403);
        }

        $otp = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $email],
            [
                'token' => Hash::make($otp),
                'created_at' => now(),
            ],
        );

        Log::info('Password reset OTP generated.', [
            'email' => $email,
            'otp' => app()->environment('local') ? $otp : '***',
        ]);

        $mail->sendPasswordReset($user, $otp, self::OTP_TTL_MINUTES);

        $payload = [
            'message' => 'Đã gửi mã OTP đặt lại mật khẩu qua email. Vui lòng kiểm tra hộp thư.',
        ];

        if (app()->environment('local') && $mail->resolveMailer() === 'log') {
            $payload['dev_otp'] = $otp;
        }

        return response()->json($payload);
    }

    /**
     * Verify the 6-digit OTP and reset the account password.
     */
    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $email = $validated['email'];

        $record = DB::table('password_reset_tokens')
            ->where('email', $email)
            ->first();

        if (! $record || ! $record->created_at) {
            return response()->json([
                'message' => 'Mã OTP không hợp lệ hoặc chưa được yêu cầu.',
            ], 422);
        }

        if (Carbon::parse($record->created_at)->addMinutes(self::OTP_TTL_MINUTES)->isPast()) {
            DB::table('password_reset_tokens')->where('email', $email)->delete();

            return response()->json([
                'message' => 'Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới.',
            ], 422);
        }

        if (! Hash::check($validated['otp'], $record->token)) {
            return response()->json([
                'message' => 'Mã OTP không chính xác.',
            ], 422);
        }

        $user = User::query()
            ->whereRaw('LOWER(email) = ?', [$email])
            ->first();

        if (! $user) {
            return response()->json([
                'message' => 'Không tìm thấy tài khoản tương ứng.',
            ], 404);
        }

        DB::transaction(function () use ($user, $validated, $email): void {
            $user->forceFill([
                'password' => $validated['password'],
            ])->save();

            $user->tokens()->delete();

            DB::table('password_reset_tokens')->where('email', $email)->delete();
        });

        return response()->json([
            'message' => 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.',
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
