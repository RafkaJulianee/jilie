<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->string('display_name', 80);
            $table->string('bio', 300)->nullable();
            $table->string('avatar_path', 255)->nullable();
            $table->enum('gender', ['male', 'female', 'other', 'prefer_not_to_say'])->default('prefer_not_to_say');
            $table->foreignId('country_id')->nullable()->constrained('countries')->nullOnDelete();
            $table->foreignId('province_id')->nullable()->constrained('provinces')->nullOnDelete();
            $table->foreignId('city_id')->nullable()->constrained('cities')->nullOnDelete();
            $table->enum('preferred_scope', ['city', 'province', 'country', 'global'])->default('country');
            $table->boolean('show_country')->default(true);
            $table->boolean('show_province')->default(true);
            $table->boolean('show_city')->default(false);
            $table->boolean('allow_text_chat')->default(true);
            $table->timestamp('media_consent_acknowledged_at')->nullable();
            $table->timestamps();

            $table->index(['country_id', 'province_id', 'city_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_profiles');
    }
};
