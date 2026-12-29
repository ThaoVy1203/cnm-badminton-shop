<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\SocialExchangeRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;
use Throwable;

class SocialAuthController extends Controller
{
    /**
     * Supported OAuth providers.
     *
     * @var list<string>
     */
    private const PROVIDERS = ['google', 'facebook'];

    /**
     * Redirect the browser to the OAuth provider's authorization page.
     */
    public function redirect(Request $request, string $provider): RedirectResponse
    {
        $provider = Str::lower(trim($provider));
        $intent = $this->resolveIntent($request->query('intent'));

        if (! $this->isSupportedProvider($provider)) {
            return $this->redirectToFrontendError($intent, 'unsupported_provider');
        }

        if (! $this->hasProviderCredentials($provider)) {
            return $this->redirectToFrontendError($intent, 'provider_not_configured', $provider);
        }

        $state = Str::random(40);
        Cache::put(
            $this->stateCacheKey($provider, $state),
            ['intent' => $intent],
            now()->addMinutes(10),
        );

        $withParams = ['state' => $state];
        if ($provider === 'google') {
            $withParams['prompt'] = 'select_account';
        }

        $driver = Socialite::driver($provider)
            ->stateless()
            ->with($withParams);

        if ($provider === 'facebook') {
            $configuredScopes = config('services.facebook.scopes');
            $driver->scopes(
                is_array($configuredScopes) && $configuredScopes !== []
                    ? $configuredScopes
                    : ['public_profile', 'email']
            );
        }

        return $driver->redirect();
    }

    /**
     * Handle the OAuth callback from Google or Facebook.
     */
    public function callback(Request $request, string $provider): RedirectResponse
    {
        $provider = Str::lower(trim($provider));

        if (! $this->isSupportedProvider($provider)) {
            return $this->redirectToFrontendError('login', 'unsupported_provider');
        }

        $state = (string) $request->query('state', '');
        $statePayload = $state !== ''
            ? Cache::pull($this->stateCacheKey($provider, $state))
            : null;
        $intent = is_array($statePayload)
            ? $this->resolveIntent($statePayload['intent'] ?? null)
            : 'login';

        if ($request->filled('error') || $request->filled('error_reason')) {
            return $this->redirectToFrontendError($intent, 'cancelled', $provider);
        }

        if (! is_array($statePayload)) {
            return $this->redirectToFrontendError('login', 'invalid_state', $provider);
        }

        if (! $this->hasProviderCredentials($provider)) {
            return $this->redirectToFrontendError($intent, 'provider_not_configured', $provider);
        }

        try {
            $driver = Socialite::driver($provider)->stateless();
            if ($provider === 'facebook') {
                $driver->fields(['id', 'name', 'email']);
            }
            $socialUser = $driver->user();
        } catch (Throwable $e) {
            Log::warning('Socialite OAuth callback failed.', [
                'provider' => $provider,
                'exception' => $e->getMessage(),
            ]);

            return $this->redirectToFrontendError($intent, 'oauth_failed', $provider);
        }

        $providerId = trim((string) $socialUser->getId());
        if ($providerId === '') {
            return $this->redirectToFrontendError($intent, 'oauth_failed', $provider);
        }

        $rawEmail = $socialUser->getEmail();
        $normalizedEmail = is_string($rawEmail) ? Str::lower(trim($rawEmail)) : '';
        $email = $normalizedEmail !== '' ? $normalizedEmail : null;

        $user = User::query()
            ->where('provider', $provider)
            ->where('provider_id', $providerId)
            ->first();

        if ($user) {
            if ($user->status === 'locked') {
                return $this->redirectToFrontendError('login', 'account_locked', $provider);
            }

            $updates = [
                'last_login_at' => now(),
            ];

            if (
                $user->email === null
                && $email !== null
                && ! User::query()->whereRaw('LOWER(email) = ?', [$email])->exists()
            ) {
                $updates['email'] = $email;
                $updates['email_verified_at'] = now();
            }

            $user->forceFill($updates)->save();
        } else {
            if ($email !== null) {
                // Do not merge with an existing account created via another auth method.
                $existingByEmail = User::query()
                    ->whereRaw('LOWER(email) = ?', [$email])
                    ->first();

                if ($existingByEmail) {
                    $errorCode = match ($existingByEmail->provider) {
                        'google' => 'email_exists_google',
                        'facebook' => 'email_exists_facebook',
                        null, '' => 'email_exists_password',
                        default => 'email_exists_other',
                    };

                    return $this->redirectToFrontendError('login', $errorCode, $provider);
                }
            }

            $displayName = trim((string) (
                $socialUser->getName()
                ?: $socialUser->getNickname()
                ?: ($email !== null ? Str::before($email, '@') : 'Khách hàng')
            ));

            $user = User::create([
                'name' => Str::limit($displayName ?: 'Khách hàng', 255, ''),
                'username' => $this->generateUniqueUsername($email, $displayName, $provider, $providerId),
                'email' => $email,
                'password' => null,
                'role' => 'customer',
                'status' => 'active',
                'provider' => $provider,
                'provider_id' => $providerId,
                'last_login_at' => now(),
            ]);

            if ($email !== null) {
                $user->forceFill([
                    'email_verified_at' => now(),
                ])->save();
            }
        }

        $exchangeCode = Str::random(64);
        Cache::put(
            $this->exchangeCacheKey($exchangeCode),
            [
                'user_id' => $user->id,
                'provider' => $provider,
            ],
            now()->addSeconds(60),
        );

        $frontendUrl = rtrim((string) config('app.frontend_url', 'http://localhost:5173'), '/');

        return redirect()->away(
            sprintf('%s/#/auth/callback?code=%s', $frontendUrl, urlencode($exchangeCode)),
        );
    }

    /**
     * Exchange a one-time social callback code for a Sanctum bearer token.
     */
    public function exchange(SocialExchangeRequest $request): JsonResponse
    {
        $code = $request->validated('code');
        $payload = Cache::pull($this->exchangeCacheKey($code));

        if (! is_array($payload) || empty($payload['user_id'])) {
            return response()->json([
                'message' => 'Phiên đăng nhập mạng xã hội không hợp lệ hoặc đã hết hạn. Vui lòng thử lại.',
            ], 401);
        }

        $user = User::query()->find($payload['user_id']);

        if (! $user) {
            return response()->json([
                'message' => 'Không tìm thấy tài khoản tương ứng. Vui lòng thử lại.',
            ], 401);
        }

        if ($user->status === 'locked') {
            return response()->json([
                'message' => 'Tài khoản của bạn đã bị tạm khóa.',
            ], 403);
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Đăng nhập thành công.',
            'token_type' => 'Bearer',
            'token' => $token,
            'user' => $user->toAuthPayload(),
        ]);
    }

    private function isSupportedProvider(string $provider): bool
    {
        return in_array($provider, self::PROVIDERS, true);
    }

    private function hasProviderCredentials(string $provider): bool
    {
        return filled(config("services.{$provider}.client_id"))
            && filled(config("services.{$provider}.client_secret"));
    }

    private function resolveIntent(mixed $intent): string
    {
        return $intent === 'register' ? 'register' : 'login';
    }

    private function stateCacheKey(string $provider, string $state): string
    {
        return "social_auth_state:{$provider}:{$state}";
    }

    private function exchangeCacheKey(string $code): string
    {
        return "social_auth_code:{$code}";
    }

    private function redirectToFrontendError(
        string $page,
        string $errorCode,
        ?string $provider = null,
    ): RedirectResponse {
        $frontendUrl = rtrim((string) config('app.frontend_url', 'http://localhost:5173'), '/');
        $targetPage = $page === 'register' ? 'register' : 'login';

        $params = ['social_error' => $errorCode];
        if ($provider !== null) {
            $params['provider'] = $provider;
        }

        return redirect()->away(
            sprintf('%s/#/%s?%s', $frontendUrl, $targetPage, http_build_query($params)),
        );
    }

    private function generateUniqueUsername(
        ?string $email,
        string $displayName,
        string $provider,
        string $providerId,
    ): string {
        $seed = $email !== null
            ? Str::before($email, '@')
            : ($displayName !== '' && $displayName !== 'Khách hàng' ? $displayName : "{$provider}_{$providerId}");

        $normalized = Str::lower(Str::ascii($seed));
        $normalized = preg_replace('/[^a-z0-9_]+/', '_', $normalized) ?? '';
        $normalized = trim(preg_replace('/_+/', '_', $normalized) ?? '', '_');

        $cleanProviderId = Str::lower(preg_replace('/[^a-zA-Z0-9]/', '', $providerId) ?? '');
        $fallback = $provider.'_'.($cleanProviderId !== '' ? Str::substr($cleanProviderId, 0, 12) : 'user');
        $base = $normalized !== '' ? Str::substr($normalized, 0, 40) : Str::substr($fallback, 0, 40);
        $candidate = $base;
        $attempt = 0;

        while (User::query()->where('username', $candidate)->exists()) {
            $attempt++;
            $suffix = $attempt <= 5
                ? (string) $attempt
                : Str::lower(Str::random(4));
            $candidate = Str::substr($base, 0, 50 - strlen($suffix) - 1).'_'.$suffix;
        }

        return $candidate;
    }
}
