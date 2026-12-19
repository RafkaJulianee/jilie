<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_status', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->enum('status', ['offline', 'online', 'searching', 'connecting', 'in_call'])->default('offline');
            $table->enum('active_scope', ['city', 'province', 'country', 'global'])->nullable();
            $table->string('socket_id', 100)->nullable()->index();
            $table->foreignId('current_session_id')->nullable()->constrained('video_sessions')->nullOnDelete();
            $table->timestamp('last_seen_at')->nullable()->index();
            $table->timestamp('updated_at')->useCurrent()->useCurrentOnUpdate();

            $table->index(['status', 'last_seen_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_status');
    }
};
