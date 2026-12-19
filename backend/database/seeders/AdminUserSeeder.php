<?php

namespace Database\Seeders;

use App\Enums\AccountStatus;
use App\Enums\MatchingScope;
use App\Enums\PresenceStatus;
use App\Enums\UserRole;
use App\Models\City;
use App\Models\Country;
use App\Models\Province;
use App\Models\User;
use App\Models\UserProfile;
use App\Models\UserStatus;
use Illuminate\Database\Seeder;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $email = env('ADMIN_EMAIL', 'admin@jilie.local');
        $password = env('ADMIN_PASSWORD', 'Admin123!@#');

        $indonesia = Country::where('code', 'ID')->first();
        $jakarta = $indonesia ? Province::where('country_id', $indonesia->id)->where('name', 'DKI Jakarta')->first() : null;
        $jakartaPusat = $jakarta ? City::where('province_id', $jakarta->id)->first() : null;

        $admin = User::firstOrCreate(
            ['email' => $email],
            [
                'name' => 'Platform Administrator',
                'username' => 'admin',
                'password' => $password,
                'email_verified_at' => now(),
                'role' => UserRole::Admin,
                'account_status' => AccountStatus::Active,
                'date_of_birth' => '1995-01-01',
                'is_age_verified' => true,
                'safety_policy_accepted_at' => now(),
            ]
        );

        UserProfile::firstOrCreate(
            ['user_id' => $admin->id],
            [
                'display_name' => 'Admin Jilie',
                'bio' => 'Administrator keamanan dan moderasi platform.',
                'country_id' => $indonesia?->id,
                'province_id' => $jakarta?->id,
                'city_id' => $jakartaPusat?->id,
                'preferred_scope' => MatchingScope::Country,
                'show_country' => true,
                'show_province' => false,
                'show_city' => false,
                'allow_text_chat' => true,
            ]
        );

        UserStatus::firstOrCreate(
            ['user_id' => $admin->id],
            ['status' => PresenceStatus::Offline]
        );
    }
}
