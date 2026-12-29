<?php

use App\Http\Controllers\Api\Admin\AdminDashboardController;
use App\Http\Controllers\Api\Admin\AdminRegionController;
use App\Http\Controllers\Api\Admin\AdminReportController;
use App\Http\Controllers\Api\Admin\AdminUserController;
use App\Http\Controllers\Api\Auth\AuthController;
use App\Http\Controllers\Api\Auth\GoogleAuthController;
use App\Http\Controllers\Api\Auth\SafetyGateController;
use App\Http\Controllers\Api\Auth\VerificationController;
use App\Http\Controllers\Api\Internal\SignalingInternalController;
use App\Http\Controllers\Api\Profile\ProfileController;
use App\Http\Controllers\Api\Realtime\WebRtcController;
use App\Http\Controllers\Api\Region\RegionController;
use App\Http\Controllers\Api\Safety\BlockController;
use App\Http\Controllers\Api\Safety\ReportController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/health', fn () => response()->json(['status' => 'ok', 'service' => 'jilie-api']));

    Route::prefix('regions')->middleware('throttle:60,1')->group(function () {
        Route::get('/countries', [RegionController::class, 'countries']);
        Route::get('/countries/{country}/provinces', [RegionController::class, 'provinces']);
        Route::get('/provinces/{province}/cities', [RegionController::class, 'cities']);
    });

    Route::prefix('auth')->group(function () {
        Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:auth');
        Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:auth');
        Route::get('/google/redirect', [GoogleAuthController::class, 'redirect'])->middleware('throttle:auth');
        Route::get('/google/callback', [GoogleAuthController::class, 'callback'])->middleware('throttle:auth');
        Route::get('/email/verify/{id}/{hash}', [VerificationController::class, 'verify'])
            ->middleware(['signed', 'throttle:auth'])
            ->name('api.verification.verify');
    });

    Route::middleware(['auth:sanctum', 'active', 'throttle:api'])->group(function () {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/email/resend', [VerificationController::class, 'resend'])->middleware('throttle:auth');
        Route::post('/auth/safety-verification', [SafetyGateController::class, 'complete']);

        Route::prefix('profile')->group(function () {
            Route::get('/', [ProfileController::class, 'show']);
            Route::put('/', [ProfileController::class, 'update']);
            Route::post('/avatar', [ProfileController::class, 'uploadAvatar'])->middleware('throttle:uploads');
            Route::delete('/avatar', [ProfileController::class, 'deleteAvatar']);
            Route::put('/privacy', [ProfileController::class, 'updatePrivacy']);
            Route::post('/media-consent', [ProfileController::class, 'acknowledgeMediaConsent']);
        });

        Route::post('/reports', [ReportController::class, 'store'])->middleware('throttle:reports');
        Route::get('/blocks', [BlockController::class, 'index']);
        Route::post('/blocks', [BlockController::class, 'store']);
        Route::delete('/blocks/{blockedUser}', [BlockController::class, 'destroy']);

        Route::get('/sessions/recent', [WebRtcController::class, 'recentSessions']);
        Route::get('/webrtc/ice-servers', [WebRtcController::class, 'iceServers'])->middleware('safety.verified');

        Route::prefix('admin')->middleware('role:admin,moderator')->group(function () {
            Route::get('/stats', [AdminDashboardController::class, 'stats']);
            Route::get('/users', [AdminUserController::class, 'index']);
            Route::get('/users/{user}', [AdminUserController::class, 'show']);
            Route::patch('/users/{user}/status', [AdminUserController::class, 'updateStatus']);

            Route::get('/reports', [AdminReportController::class, 'index']);
            Route::get('/reports/{report}', [AdminReportController::class, 'show']);
            Route::patch('/reports/{report}', [AdminReportController::class, 'review']);

            Route::prefix('regions')->middleware('role:admin')->group(function () {
                Route::get('/countries', [AdminRegionController::class, 'listCountries']);
                Route::post('/countries', [AdminRegionController::class, 'storeCountry']);
                Route::put('/countries/{country}', [AdminRegionController::class, 'updateCountry']);
                Route::delete('/countries/{country}', [AdminRegionController::class, 'destroyCountry']);

                Route::get('/provinces', [AdminRegionController::class, 'listProvinces']);
                Route::post('/provinces', [AdminRegionController::class, 'storeProvince']);
                Route::put('/provinces/{province}', [AdminRegionController::class, 'updateProvince']);
                Route::delete('/provinces/{province}', [AdminRegionController::class, 'destroyProvince']);

                Route::get('/cities', [AdminRegionController::class, 'listCities']);
                Route::post('/cities', [AdminRegionController::class, 'storeCity']);
                Route::put('/cities/{city}', [AdminRegionController::class, 'updateCity']);
                Route::delete('/cities/{city}', [AdminRegionController::class, 'destroyCity']);
            });
        });
    });

    Route::prefix('internal')->middleware('internal.secret')->group(function () {
        Route::post('/socket-auth', [SignalingInternalController::class, 'socketAuth']);
        Route::patch('/users/{user}/status', [SignalingInternalController::class, 'updateUserStatus']);
        Route::post('/sessions', [SignalingInternalController::class, 'createSession']);
        Route::patch('/sessions/{sessionUuid}/connected', [SignalingInternalController::class, 'markSessionConnected']);
        Route::patch('/sessions/{sessionUuid}/end', [SignalingInternalController::class, 'endSession']);
        Route::post('/sessions/{sessionUuid}/messages', [SignalingInternalController::class, 'storeMessage']);
    });
});
