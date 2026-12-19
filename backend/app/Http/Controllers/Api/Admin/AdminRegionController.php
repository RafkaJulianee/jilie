<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\City;
use App\Models\Country;
use App\Models\Province;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminRegionController extends Controller
{
    public function listCountries(): JsonResponse
    {
        $countries = Country::withCount(['provinces', 'userProfiles'])->orderBy('name')->get();

        return response()->json(['data' => $countries]);
    }

    public function storeCountry(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'size:2', 'alpha', 'unique:countries,code'],
            'name' => ['required', 'string', 'max:120', 'unique:countries,name'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $country = Country::create([
            'code' => strtoupper($validated['code']),
            'name' => trim($validated['name']),
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json(['message' => 'Negara berhasil ditambahkan.', 'data' => $country], 201);
    }

    public function updateCountry(Request $request, Country $country): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['sometimes', 'string', 'size:2', 'alpha', Rule::unique('countries', 'code')->ignore($country->id)],
            'name' => ['sometimes', 'string', 'max:120', Rule::unique('countries', 'name')->ignore($country->id)],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        if (isset($validated['code'])) {
            $validated['code'] = strtoupper($validated['code']);
        }

        $country->update($validated);

        return response()->json(['message' => 'Negara berhasil diperbarui.', 'data' => $country]);
    }

    public function destroyCountry(Country $country): JsonResponse
    {
        if ($country->provinces()->exists() || $country->userProfiles()->exists()) {
            return response()->json([
                'message' => 'Negara tidak dapat dihapus karena masih memiliki provinsi atau pengguna terkait. Nonaktifkan saja statusnya.',
            ], 409);
        }

        $country->delete();

        return response()->json(['message' => 'Negara berhasil dihapus.']);
    }

    public function listProvinces(Request $request): JsonResponse
    {
        $query = Province::with('country:id,code,name')->withCount(['cities', 'userProfiles']);

        if ($countryId = $request->query('country_id')) {
            $query->where('country_id', $countryId);
        }

        return response()->json(['data' => $query->orderBy('name')->get()]);
    }

    public function storeProvince(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'country_id' => ['required', 'integer', 'exists:countries,id'],
            'code' => ['nullable', 'string', 'max:20'],
            'name' => [
                'required',
                'string',
                'max:120',
                Rule::unique('provinces', 'name')->where('country_id', $request->integer('country_id')),
            ],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $province = Province::create([
            'country_id' => $validated['country_id'],
            'code' => $validated['code'] ?? null,
            'name' => trim($validated['name']),
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json(['message' => 'Provinsi berhasil ditambahkan.', 'data' => $province], 201);
    }

    public function updateProvince(Request $request, Province $province): JsonResponse
    {
        $countryId = $request->integer('country_id', $province->country_id);

        $validated = $request->validate([
            'country_id' => ['sometimes', 'integer', 'exists:countries,id'],
            'code' => ['nullable', 'string', 'max:20'],
            'name' => [
                'sometimes',
                'string',
                'max:120',
                Rule::unique('provinces', 'name')->where('country_id', $countryId)->ignore($province->id),
            ],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $province->update($validated);

        return response()->json(['message' => 'Provinsi berhasil diperbarui.', 'data' => $province]);
    }

    public function destroyProvince(Province $province): JsonResponse
    {
        if ($province->cities()->exists() || $province->userProfiles()->exists()) {
            return response()->json([
                'message' => 'Provinsi tidak dapat dihapus karena masih memiliki kabupaten/kota atau pengguna terkait.',
            ], 409);
        }

        $province->delete();

        return response()->json(['message' => 'Provinsi berhasil dihapus.']);
    }

    public function listCities(Request $request): JsonResponse
    {
        $query = City::with(['province:id,country_id,name', 'province.country:id,code,name'])
            ->withCount('userProfiles');

        if ($provinceId = $request->query('province_id')) {
            $query->where('province_id', $provinceId);
        }

        return response()->json(['data' => $query->orderBy('name')->get()]);
    }

    public function storeCity(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'province_id' => ['required', 'integer', 'exists:provinces,id'],
            'type' => ['required', Rule::in(['kota', 'kabupaten', 'city'])],
            'name' => [
                'required',
                'string',
                'max:120',
                Rule::unique('cities', 'name')->where('province_id', $request->integer('province_id')),
            ],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $city = City::create([
            'province_id' => $validated['province_id'],
            'type' => $validated['type'],
            'name' => trim($validated['name']),
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json(['message' => 'Kabupaten/kota berhasil ditambahkan.', 'data' => $city], 201);
    }

    public function updateCity(Request $request, City $city): JsonResponse
    {
        $provinceId = $request->integer('province_id', $city->province_id);

        $validated = $request->validate([
            'province_id' => ['sometimes', 'integer', 'exists:provinces,id'],
            'type' => ['sometimes', Rule::in(['kota', 'kabupaten', 'city'])],
            'name' => [
                'sometimes',
                'string',
                'max:120',
                Rule::unique('cities', 'name')->where('province_id', $provinceId)->ignore($city->id),
            ],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $city->update($validated);

        return response()->json(['message' => 'Kabupaten/kota berhasil diperbarui.', 'data' => $city]);
    }

    public function destroyCity(City $city): JsonResponse
    {
        if ($city->userProfiles()->exists()) {
            return response()->json([
                'message' => 'Kabupaten/kota tidak dapat dihapus karena masih digunakan oleh profil pengguna.',
            ], 409);
        }

        $city->delete();

        return response()->json(['message' => 'Kabupaten/kota berhasil dihapus.']);
    }
}
