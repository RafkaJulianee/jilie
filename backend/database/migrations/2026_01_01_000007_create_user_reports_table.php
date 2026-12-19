<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('reporter_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('reported_user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('video_session_id')->nullable()->constrained('video_sessions')->nullOnDelete();
            $table->enum('reason', [
                'nudity_sexual',
                'harassment',
                'hate_speech',
                'spam_scam',
                'underage',
                'violence',
                'impersonation',
                'other',
            ]);
            $table->text('description')->nullable();
            $table->enum('status', ['pending', 'reviewing', 'resolved', 'dismissed'])->default('pending');
            $table->enum('action_taken', ['none', 'warning', 'suspended', 'banned'])->default('none');
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->text('moderator_notes')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index(['reported_user_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_reports');
    }
};
