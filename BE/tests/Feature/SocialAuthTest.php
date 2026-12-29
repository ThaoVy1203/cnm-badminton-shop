<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Cache;
use Laravel\Socialite\Contracts\User as SocialiteUserContract;
use Laravel\Socialite\Facades\Socialite;
use Mockery;
use Tests\TestCase;

class SocialAuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'app.frontend_url' => 'http://localhost:5173',
            'services.google.client_id' => 'test-google-id',
            'services.google.client_secret' => 'test-google-secret',
            'services.google.redirect' => 'http://localhost:8000/api/auth/google/callback',
            'services.facebook.client_id' => 'test-facebook-id',
            'services.facebook.client_secret' => 'test-facebook-secret',
            'services.facebook.redirect' => 'http://localhost:8000/api/auth/facebook/callback',
        ]);
    }

    public function test_redirect_returns_provider_authorization_redirect_with_state(): void
    {
        $capturedState = null;

        $driver = Mockery::mock();
        $driver->shouldReceive('stateless')->once()->andReturnSelf();
        $driver->shouldReceive('with')->once()->withArgs(function (array $params) use (&$capturedState): bool {
            $capturedState = $params['state'] ?? null;

            return is_string($capturedState)
                && strlen($capturedState) === 40
                && ($params['prompt'] ?? null) === 'select_account';
        })->andReturnSelf();
        $driver->shouldReceive('redirect')->once()->andReturn(
            new RedirectResponse('https://accounts.google.com/o/oauth2/auth?mock=1')
        );

        Socialite::shouldReceive('driver')->once()->with('google')->andReturn($driver);

        $response = $this->get('/api/auth/google/redirect');

        $response->assertRedirect('https://accounts.google.com/o/oauth2/auth?mock=1');
        $this->assertNotNull($capturedState);
        $this->assertSame(
            ['intent' => 'login'],
            Cache::get("social_auth_state:google:{$capturedState}")
        );
    }

    public function test_facebook_redirect_uses_configured_scopes(): void
    {
        config(['services.facebook.scopes' => ['public_profile']]);

        $driver = Mockery::mock();
        $driver->shouldReceive('stateless')->once()->andReturnSelf();
        $driver->shouldReceive('with')->once()->withArgs(
            fn (array $params): bool => is_string($params['state'] ?? null) && strlen($params['state']) === 40
        )->andReturnSelf();
        $driver->shouldReceive('scopes')->once()->with(['public_profile'])->andReturnSelf();
        $driver->shouldReceive('redirect')->once()->andReturn(
            new RedirectResponse('https://www.facebook.com/v23.0/dialog/oauth?mock=1')
        );

        Socialite::shouldReceive('driver')->once()->with('facebook')->andReturn($driver);

        $this->get('/api/auth/facebook/redirect')
            ->assertRedirect('https://www.facebook.com/v23.0/dialog/oauth?mock=1');
    }

    public function test_oauth_compliance_pages_return_ok(): void
    {
        $this->get('/privacy-policy')
            ->assertOk()
            ->assertSee('Goodminton');

        $this->get('/data-deletion')
            ->assertOk()
            ->assertSee('Goodminton');
    }

    public function test_redirect_handles_missing_provider_credentials_gracefully(): void
    {
        config(['services.facebook.client_id' => null, 'services.facebook.client_secret' => null]);

        $response = $this->get('/api/auth/facebook/redirect?intent=register');

        $response->assertRedirect(
            'http://localhost:5173/#/register?social_error=provider_not_configured&provider=facebook'
        );
    }

    public function test_redirect_rejects_unsupported_provider(): void
    {
        $response = $this->get('/api/auth/github/redirect');

        $response->assertRedirect(
            'http://localhost:5173/#/login?social_error=unsupported_provider'
        );
    }

    public function test_google_callback_creates_new_user_and_exchanges_one_time_code(): void
    {
        $state = str_repeat('a', 40);
        Cache::put("social_auth_state:google:{$state}", ['intent' => 'login'], now()->addMinutes(10));

        $this->mockSocialiteCallback('google', [
            'id' => 'google-uid-1001',
            'name' => 'Lê Minh Anh',
            'email' => 'MinhAnh@gmail.com',
        ]);

        $callbackResponse = $this->get("/api/auth/google/callback?state={$state}&code=oauth-code");

        $callbackResponse->assertStatus(302);
        $location = (string) $callbackResponse->headers->get('Location');
        $this->assertStringStartsWith('http://localhost:5173/#/auth/callback?code=', $location);

        parse_str((string) parse_url($location, PHP_URL_FRAGMENT) ? explode('?', $location, 2)[1] : '', $query);
        $exchangeCode = $query['code'] ?? '';
        $this->assertNotSame('', $exchangeCode);

        $this->assertDatabaseHas('users', [
            'email' => 'minhanh@gmail.com',
            'username' => 'minhanh',
            'name' => 'Lê Minh Anh',
            'role' => 'customer',
            'status' => 'active',
            'provider' => 'google',
            'provider_id' => 'google-uid-1001',
            'password' => null,
        ]);

        // Exchange code once for a Sanctum Bearer token
        $exchangeResponse = $this->postJson('/api/auth/social/exchange', [
            'code' => $exchangeCode,
        ]);

        $exchangeResponse
            ->assertOk()
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('user.email', 'minhanh@gmail.com')
            ->assertJsonPath('user.provider', 'google')
            ->assertJsonPath('user.has_password', false)
            ->assertJsonPath('user.role', 'customer');

        $token = $exchangeResponse->json('token');
        $this->assertIsString($token);
        $this->assertNotEmpty($token);

        // Verify Sanctum token works on /api/me
        $this->withToken($token)
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('user.email', 'minhanh@gmail.com');

        // Reusing the same one-time code must fail
        $this->postJson('/api/auth/social/exchange', [
            'code' => $exchangeCode,
        ])->assertStatus(401);
    }

    public function test_callback_logs_in_existing_social_user_without_creating_duplicate(): void
    {
        $existing = User::create([
            'name' => 'Trần Thảo Vy',
            'username' => 'thaovy',
            'email' => 'thaovy@gmail.com',
            'password' => null,
            'role' => 'customer',
            'status' => 'active',
            'provider' => 'facebook',
            'provider_id' => 'fb-uid-555',
        ]);

        $state = str_repeat('b', 40);
        Cache::put("social_auth_state:facebook:{$state}", ['intent' => 'login'], now()->addMinutes(10));

        $this->mockSocialiteCallback('facebook', [
            'id' => 'fb-uid-555',
            'name' => 'Trần Thảo Vy',
            'email' => 'thaovy@gmail.com',
        ]);

        $response = $this->get("/api/auth/facebook/callback?state={$state}&code=oauth-code");

        $response->assertStatus(302);
        $this->assertStringStartsWith(
            'http://localhost:5173/#/auth/callback?code=',
            (string) $response->headers->get('Location')
        );
        $this->assertSame(1, User::query()->count());
        $this->assertNotNull($existing->fresh()->last_login_at);
    }

    public function test_callback_rejects_locked_social_user(): void
    {
        User::create([
            'name' => 'Tài Khoản Khóa',
            'username' => 'locked_social',
            'email' => 'locked@gmail.com',
            'password' => null,
            'role' => 'customer',
            'status' => 'locked',
            'provider' => 'google',
            'provider_id' => 'google-locked-1',
        ]);

        $state = str_repeat('c', 40);
        Cache::put("social_auth_state:google:{$state}", ['intent' => 'login'], now()->addMinutes(10));

        $this->mockSocialiteCallback('google', [
            'id' => 'google-locked-1',
            'name' => 'Tài Khoản Khóa',
            'email' => 'locked@gmail.com',
        ]);

        $response = $this->get("/api/auth/google/callback?state={$state}&code=oauth-code");

        $response->assertRedirect(
            'http://localhost:5173/#/login?social_error=account_locked&provider=google'
        );
    }

    public function test_callback_rejects_and_does_not_merge_when_email_exists_with_password_account(): void
    {
        $passwordUser = User::create([
            'name' => 'Nguyễn Minh Tuấn',
            'username' => 'minhtuan',
            'email' => 'minhtuan@gmail.com',
            'password' => 'secret123',
            'role' => 'customer',
            'status' => 'active',
        ]);

        $state = str_repeat('d', 40);
        Cache::put("social_auth_state:google:{$state}", ['intent' => 'login'], now()->addMinutes(10));

        $this->mockSocialiteCallback('google', [
            'id' => 'google-uid-999',
            'name' => 'Nguyễn Minh Tuấn',
            'email' => 'minhtuan@gmail.com',
        ]);

        $response = $this->get("/api/auth/google/callback?state={$state}&code=oauth-code");

        $response->assertRedirect(
            'http://localhost:5173/#/login?social_error=email_exists_password&provider=google'
        );

        $passwordUser->refresh();
        $this->assertNull($passwordUser->provider);
        $this->assertNull($passwordUser->provider_id);
        $this->assertSame(1, User::query()->count());
    }

    public function test_callback_rejects_and_does_not_merge_when_email_exists_with_another_social_provider(): void
    {
        $googleUser = User::create([
            'name' => 'Phạm Gia Huy',
            'username' => 'giahuy',
            'email' => 'giahuy@gmail.com',
            'password' => null,
            'role' => 'customer',
            'status' => 'active',
            'provider' => 'google',
            'provider_id' => 'google-uid-777',
        ]);

        $state = str_repeat('e', 40);
        Cache::put("social_auth_state:facebook:{$state}", ['intent' => 'login'], now()->addMinutes(10));

        $this->mockSocialiteCallback('facebook', [
            'id' => 'fb-uid-777',
            'name' => 'Phạm Gia Huy',
            'email' => 'giahuy@gmail.com',
        ]);

        $response = $this->get("/api/auth/facebook/callback?state={$state}&code=oauth-code");

        $response->assertRedirect(
            'http://localhost:5173/#/login?social_error=email_exists_google&provider=facebook'
        );

        $googleUser->refresh();
        $this->assertSame('google', $googleUser->provider);
        $this->assertSame('google-uid-777', $googleUser->provider_id);
        $this->assertSame(1, User::query()->count());
    }

    public function test_facebook_callback_allows_users_without_email(): void
    {
        $stateOne = str_repeat('f', 40);
        Cache::put("social_auth_state:facebook:{$stateOne}", ['intent' => 'register'], now()->addMinutes(10));

        $this->mockSocialiteCallback('facebook', [
            'id' => 'fb-no-email-1',
            'name' => 'Nguyễn Văn An',
            'email' => null,
        ]);

        $responseOne = $this->get("/api/auth/facebook/callback?state={$stateOne}&code=oauth-code");

        $responseOne->assertStatus(302);
        $this->assertStringStartsWith(
            'http://localhost:5173/#/auth/callback?code=',
            (string) $responseOne->headers->get('Location')
        );
        $this->assertDatabaseHas('users', [
            'provider' => 'facebook',
            'provider_id' => 'fb-no-email-1',
            'email' => null,
            'username' => 'nguyen_van_an',
        ]);

        // Ensure a second Facebook user without email can also sign up cleanly
        $stateTwo = str_repeat('k', 40);
        Cache::put("social_auth_state:facebook:{$stateTwo}", ['intent' => 'login'], now()->addMinutes(10));

        $this->mockSocialiteCallback('facebook', [
            'id' => 'fb-no-email-2',
            'name' => 'Nguyễn Văn An',
            'email' => '',
        ]);

        $responseTwo = $this->get("/api/auth/facebook/callback?state={$stateTwo}&code=oauth-code");

        $responseTwo->assertStatus(302);
        $this->assertStringStartsWith(
            'http://localhost:5173/#/auth/callback?code=',
            (string) $responseTwo->headers->get('Location')
        );
        $this->assertDatabaseHas('users', [
            'provider' => 'facebook',
            'provider_id' => 'fb-no-email-2',
            'email' => null,
            'username' => 'nguyen_van_an_1',
        ]);
        $this->assertSame(2, User::query()->count());
    }

    public function test_callback_handles_user_cancellation(): void
    {
        $state = str_repeat('g', 40);
        Cache::put("social_auth_state:google:{$state}", ['intent' => 'register'], now()->addMinutes(10));

        $response = $this->get("/api/auth/google/callback?state={$state}&error=access_denied");

        $response->assertRedirect(
            'http://localhost:5173/#/register?social_error=cancelled&provider=google'
        );
    }

    public function test_callback_rejects_invalid_state(): void
    {
        $response = $this->get('/api/auth/google/callback?state=invalid-state&code=oauth-code');

        $response->assertRedirect(
            'http://localhost:5173/#/login?social_error=invalid_state&provider=google'
        );
    }

    public function test_callback_generates_unique_username_on_collision(): void
    {
        User::create([
            'name' => 'Existing User',
            'username' => 'badminton',
            'email' => 'existing@other.com',
            'password' => 'secret123',
            'role' => 'customer',
            'status' => 'active',
        ]);

        $state = str_repeat('h', 40);
        Cache::put("social_auth_state:google:{$state}", ['intent' => 'login'], now()->addMinutes(10));

        $this->mockSocialiteCallback('google', [
            'id' => 'google-uid-collision',
            'name' => 'New Player',
            'email' => 'badminton@gmail.com',
        ]);

        $response = $this->get("/api/auth/google/callback?state={$state}&code=oauth-code");

        $response->assertStatus(302);
        $this->assertDatabaseHas('users', [
            'email' => 'badminton@gmail.com',
            'username' => 'badminton_1',
            'provider' => 'google',
            'provider_id' => 'google-uid-collision',
        ]);
    }

    public function test_exchange_validates_code_input(): void
    {
        $this->postJson('/api/auth/social/exchange', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['code']);

        $this->postJson('/api/auth/social/exchange', [
            'code' => str_repeat('z', 64),
        ])->assertStatus(401);
    }

    public function test_auth_endpoints_enforce_rate_limiting(): void
    {
        for ($i = 0; $i < 15; $i++) {
            $this->postJson('/api/auth/social/exchange', [
                'code' => str_repeat('z', 64),
            ])->assertStatus(401);
        }

        $this->postJson('/api/auth/social/exchange', [
            'code' => str_repeat('z', 64),
        ])->assertStatus(429);
    }

    /**
     * Mock Socialite::driver($provider)->stateless()->user().
     *
     * @param  array{id: string, name: ?string, email: ?string}  $attributes
     */
    private function mockSocialiteCallback(string $provider, array $attributes): void
    {
        $socialUser = Mockery::mock(SocialiteUserContract::class);
        $socialUser->shouldReceive('getId')->andReturn($attributes['id']);
        $socialUser->shouldReceive('getName')->andReturn($attributes['name']);
        $socialUser->shouldReceive('getNickname')->andReturn(null);
        $socialUser->shouldReceive('getEmail')->andReturn($attributes['email']);

        $driver = Mockery::mock();
        $driver->shouldReceive('stateless')->once()->andReturnSelf();
        if ($provider === 'facebook') {
            $driver->shouldReceive('fields')->once()->with(['id', 'name', 'email'])->andReturnSelf();
        }
        $driver->shouldReceive('user')->once()->andReturn($socialUser);

        Socialite::shouldReceive('driver')->once()->with($provider)->andReturn($driver);
    }
}
