<?php

namespace Tests\Feature;

use App\Enums\AccountStatus;
use App\Enums\UserRole;
use App\Models\City;
use App\Models\Country;
use App\Models\Province;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class PlatformBackendTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_public_regions_hierarchy_returns_seeded_data(): void
    {
        $countries = $this->getJson('/api/v1/regions/countries')
            ->assertOk()
            ->json('data');

        $indonesia = collect($countries)->firstWhere('code', 'ID');
        $this->assertNotNull($indonesia);

        $provinces = $this->getJson("/api/v1/regions/countries/{$indonesia['id']}/provinces")
            ->assertOk()
            ->json('data');

        $jabar = collect($provinces)->firstWhere('name', 'Jawa Barat');
        $this->assertNotNull($jabar);

        $cities = $this->getJson("/api/v1/regions/provinces/{$jabar['id']}/cities")
            ->assertOk()
            ->json('data');

        $this->assertNotEmpty($cities);
    }

    public function test_registration_enforces_age_and_region_hierarchy_and_safety_gate(): void
    {
        Notification::fake();

        $indonesia = Country::where('code', 'ID')->firstOrFail();
        $jabar = Province::where('country_id', $indonesia->id)->where('name', 'Jawa Barat')->firstOrFail();
        $bandung = City::where('province_id', $jabar->id)->firstOrFail();
        $malaysia = Country::where('code', 'MY')->firstOrFail();

        // Underage user must be rejected.
        $this->postJson('/api/v1/auth/register', [
            'name' => 'Young User',
            'username' => 'young_user',
            'email' => 'young@example.com',
            'password' => 'Secret1234',
            'password_confirmation' => 'Secret1234',
            'date_of_birth' => now()->subYears(16)->toDateString(),
            'accept_safety_policy' => true,
            'country_id' => $indonesia->id,
        ])->assertStatus(422)->assertJsonValidationErrors(['date_of_birth']);

        // Mismatched country and province must be rejected.
        $this->postJson('/api/v1/auth/register', [
            'name' => 'Mismatch User',
            'username' => 'mismatch_user',
            'email' => 'mismatch@example.com',
            'password' => 'Secret1234',
            'password_confirmation' => 'Secret1234',
            'date_of_birth' => '1999-05-10',
            'accept_safety_policy' => true,
            'country_id' => $malaysia->id,
            'province_id' => $jabar->id,
        ])->assertStatus(422)->assertJsonValidationErrors(['province_id']);

        $registerRes = $this->postJson('/api/v1/auth/register', [
            'name' => 'Raka Pratama',
            'username' => 'raka_bdg',
            'email' => 'raka@example.com',
            'password' => 'Secret1234',
            'password_confirmation' => 'Secret1234',
            'date_of_birth' => '1999-05-10',
            'accept_safety_policy' => true,
            'country_id' => $indonesia->id,
            'province_id' => $jabar->id,
            'city_id' => $bandung->id,
            'preferred_scope' => 'city',
        ])->assertCreated();

        $token = $registerRes->json('token');
        $userId = $registerRes->json('user.id');

        // Unverified email cannot fetch WebRTC ICE servers yet.
        $this->withToken($token)
            ->getJson('/api/v1/webrtc/ice-servers')
            ->assertForbidden();

        // Verify email via signed route.
        $verifyUrl = URL::temporarySignedRoute('api.verification.verify', now()->addMinutes(30), [
            'id' => $userId,
            'hash' => sha1('raka@example.com'),
        ]);

        $this->getJson($verifyUrl)
            ->assertOk()
            ->assertJson(['email_verified' => true]);

        $this->app['auth']->forgetGuards();

        // After verification, ICE servers endpoint succeeds.
        $this->withToken($token)
            ->getJson('/api/v1/webrtc/ice-servers')
            ->assertOk()
            ->assertJsonStructure(['iceServers', 'iceCandidatePoolSize']);
    }

    public function test_profile_avatar_and_privacy_updates_work(): void
    {
        Storage::fake('public');

        $user = $this->createVerifiedUser('dina@example.com', 'dina_id');
        $token = $user->createToken('test')->plainTextToken;

        $this->withToken($token)
            ->putJson('/api/v1/profile', [
                'display_name' => 'Dina S.',
                'bio' => 'Suka ngobrol teknologi dan kopi.',
                'preferred_scope' => 'province',
            ])
            ->assertOk()
            ->assertJsonPath('user.profile.display_name', 'Dina S.')
            ->assertJsonPath('user.profile.preferred_scope', 'province');

        $this->withToken($token)
            ->putJson('/api/v1/profile/privacy', [
                'show_city' => true,
                'allow_text_chat' => false,
            ])
            ->assertOk()
            ->assertJsonPath('user.profile.privacy.show_city', true)
            ->assertJsonPath('user.profile.privacy.allow_text_chat', false);

        $avatar = UploadedFile::fake()->image('avatar.png', 200, 200);
        $this->withToken($token)
            ->post('/api/v1/profile/avatar', ['avatar' => $avatar], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonStructure(['avatar_url']);

        $this->withToken($token)
            ->deleteJson('/api/v1/profile/avatar')
            ->assertOk();

        $this->withToken($token)
            ->postJson('/api/v1/profile/media-consent', ['accepted' => true])
            ->assertOk();

        $this->assertNotNull($user->profile->fresh()->media_consent_acknowledged_at);
    }

    public function test_internal_signaling_lifecycle_and_safety_blocks_reports(): void
    {
        $userA = $this->createVerifiedUser('alice@example.com', 'alice_jkt');
        $userB = $this->createVerifiedUser('bob@example.com', 'bob_jkt');

        $tokenA = $userA->createToken('web')->plainTextToken;
        $secret = config('services.signaling.internal_secret');

        // Reject missing internal secret.
        $this->postJson('/api/v1/internal/socket-auth', ['token' => $tokenA])
            ->assertUnauthorized();

        // Valid internal socket auth returns region & sanitized partner card without email.
        $authRes = $this->withHeader('X-Internal-Secret', $secret)
            ->postJson('/api/v1/internal/socket-auth', ['token' => $tokenA])
            ->assertOk()
            ->assertJsonPath('user_id', $userA->id)
            ->assertJsonMissingPath('partner_card.email');

        $this->assertArrayHasKey('country_id', $authRes->json('region'));

        // Create session, mark connected, store normal & flagged messages, then end session.
        $sessionUuid = $this->withHeader('X-Internal-Secret', $secret)
            ->postJson('/api/v1/internal/sessions', [
                'user_one_id' => $userA->id,
                'user_two_id' => $userB->id,
                'matched_scope' => 'city',
            ])
            ->assertCreated()
            ->json('session_uuid');

        $this->withHeader('X-Internal-Secret', $secret)
            ->patchJson("/api/v1/internal/sessions/{$sessionUuid}/connected")
            ->assertOk()
            ->assertJson(['status' => 'active']);

        $this->withHeader('X-Internal-Secret', $secret)
            ->postJson("/api/v1/internal/sessions/{$sessionUuid}/messages", [
                'sender_id' => $userA->id,
                'message' => 'Halo, salam kenal!',
            ])
            ->assertCreated()
            ->assertJson(['is_flagged' => false]);

        $this->withHeader('X-Internal-Secret', $secret)
            ->postJson("/api/v1/internal/sessions/{$sessionUuid}/messages", [
                'sender_id' => $userB->id,
                'message' => 'Kunjungi https://scam.example.com slot gacor',
            ])
            ->assertCreated()
            ->assertJson(['is_flagged' => true]);

        // User A reports User B during active session (also_block = true).
        $this->withToken($tokenA)
            ->postJson('/api/v1/reports', [
                'reported_user_id' => $userB->id,
                'session_uuid' => $sessionUuid,
                'reason' => 'spam_scam',
                'description' => 'Mengirim tautan spam judi online.',
                'also_block' => true,
            ])
            ->assertCreated();

        // Block must appear in mutual blocked IDs for both peers.
        $this->assertContains($userB->id, $userA->fresh()->mutualBlockedUserIds());
        $this->assertContains($userA->id, $userB->fresh()->mutualBlockedUserIds());

        // User A can list and unblock.
        $this->withToken($tokenA)
            ->getJson('/api/v1/blocks')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->withToken($tokenA)
            ->deleteJson("/api/v1/blocks/{$userB->id}")
            ->assertOk();

        $this->assertEmpty($userA->fresh()->mutualBlockedUserIds());
    }

    public function test_admin_moderation_stats_and_region_management(): void
    {
        $regularUser = $this->createVerifiedUser('member@example.com', 'member_one');
        $memberToken = $regularUser->createToken('web')->plainTextToken;

        // Regular user cannot access admin dashboard.
        $this->withToken($memberToken)
            ->getJson('/api/v1/admin/stats')
            ->assertForbidden();

        $admin = User::where('role', UserRole::Admin->value)->firstOrFail();
        $adminToken = $admin->createToken('admin-web')->plainTextToken;

        $this->app['auth']->forgetGuards();

        $this->withToken($adminToken)
            ->getJson('/api/v1/admin/stats')
            ->assertOk()
            ->assertJsonStructure([
                'summary' => [
                    'total_users',
                    'active_users',
                    'online_users',
                    'total_sessions',
                    'total_reports',
                    'restricted_users',
                ],
                'users_by_country',
            ]);

        // Ban member -> member can no longer authenticate or call protected APIs.
        $this->withToken($adminToken)
            ->patchJson("/api/v1/admin/users/{$regularUser->id}/status", [
                'account_status' => AccountStatus::Banned->value,
                'ban_reason' => 'Pelanggaran berat berulang.',
            ])
            ->assertOk();

        $this->app['auth']->forgetGuards();

        $this->withToken($memberToken)
            ->getJson('/api/v1/auth/me')
            ->assertUnauthorized();

        $this->postJson('/api/v1/auth/login', [
            'login' => 'member@example.com',
            'password' => 'Secret1234',
        ])->assertForbidden();

        $this->app['auth']->forgetGuards();

        // Admin region CRUD + conflict guard for referenced country.
        $indonesia = Country::where('code', 'ID')->firstOrFail();
        $this->withToken($adminToken)
            ->deleteJson("/api/v1/admin/regions/countries/{$indonesia->id}")
            ->assertStatus(409);

        $newCountryId = $this->withToken($adminToken)
            ->postJson('/api/v1/admin/regions/countries', [
                'code' => 'TH',
                'name' => 'Thailand',
            ])
            ->assertCreated()
            ->json('data.id');

        $this->withToken($adminToken)
            ->deleteJson("/api/v1/admin/regions/countries/{$newCountryId}")
            ->assertOk();
    }

    private function createVerifiedUser(string $email, string $username): User
    {
        $indonesia = Country::where('code', 'ID')->firstOrFail();
        $jakarta = Province::where('country_id', $indonesia->id)->where('name', 'DKI Jakarta')->firstOrFail();
        $city = City::where('province_id', $jakarta->id)->firstOrFail();

        $user = User::create([
            'name' => ucfirst($username),
            'username' => $username,
            'email' => $email,
            'email_verified_at' => now(),
            'password' => 'Secret1234',
            'role' => UserRole::User,
            'account_status' => AccountStatus::Active,
            'date_of_birth' => '1998-04-12',
            'is_age_verified' => true,
            'safety_policy_accepted_at' => now(),
        ]);

        $user->profile()->create([
            'display_name' => ucfirst($username),
            'country_id' => $indonesia->id,
            'province_id' => $jakarta->id,
            'city_id' => $city->id,
            'preferred_scope' => 'city',
        ]);

        $user->status()->create(['status' => 'offline']);

        return $user;
    }
}
