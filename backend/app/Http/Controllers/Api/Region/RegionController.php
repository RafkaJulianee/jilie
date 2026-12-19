<?php

namespace App\Http\Controllers\Api\Region;

use App\Http\Controllers\Controller;
use App\Models\City;
use App\Models\Country;
use App\Models\Province;
use Illuminate\Http\JsonResponse;

class RegionController extends Controller
{
    public function countries(): JsonResponse
    {
        $countries = Country::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'code', 'name']);

        return response()->json(['data' => $countries]);
    }

    public function provinces(Country $country): JsonResponse
    {
        $provinces = Province::query()
            ->where('country_id', $country->id)
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'country_id', 'code', 'name']);

        return response()->json(['data' => $provinces]);
    }

    public function cities(Province $province): JsonResponse
    {
        $cities = City::query()
            ->where('province_id', $province->id)
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'province_id', 'type', 'name']);

        return response()->json(['data' => $cities]);
    }
}
