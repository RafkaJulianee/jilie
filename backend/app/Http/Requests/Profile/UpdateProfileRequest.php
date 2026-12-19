<?php

namespace App\Http\Requests\Profile;

use App\Enums\MatchingScope;
use App\Models\City;
use App\Models\Province;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $userId = $this->user()?->id;

        return [
            'name' => ['sometimes', 'string', 'min:2', 'max:100'],
            'username' => ['sometimes', 'string', 'min:3', 'max:50', 'regex:/^[a-zA-Z0-9._-]+$/', Rule::unique('users', 'username')->ignore($userId)],
            'display_name' => ['sometimes', 'string', 'min:2', 'max:80'],
            'bio' => ['nullable', 'string', 'max:300'],
            'gender' => ['sometimes', Rule::in(['male', 'female', 'other', 'prefer_not_to_say'])],
            'country_id' => ['sometimes', 'required', 'integer', 'exists:countries,id'],
            'province_id' => ['nullable', 'integer', 'exists:provinces,id'],
            'city_id' => ['nullable', 'integer', 'exists:cities,id'],
            'preferred_scope' => ['sometimes', Rule::enum(MatchingScope::class)],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                $profile = $this->user()?->profile;
                $countryId = $this->has('country_id') ? $this->integer('country_id') : $profile?->country_id;
                $provinceId = $this->has('province_id')
                    ? ($this->filled('province_id') ? $this->integer('province_id') : null)
                    : $profile?->province_id;
                $cityId = $this->has('city_id')
                    ? ($this->filled('city_id') ? $this->integer('city_id') : null)
                    : $profile?->city_id;

                if ($provinceId !== null && $countryId !== null) {
                    if (! Province::where('id', $provinceId)->where('country_id', $countryId)->exists()) {
                        $validator->errors()->add('province_id', 'Provinsi tidak sesuai dengan negara yang dipilih.');
                    }
                }

                if ($cityId !== null) {
                    if ($provinceId === null) {
                        $validator->errors()->add('province_id', 'Provinsi wajib dipilih jika memilih kabupaten/kota.');
                    } elseif (! City::where('id', $cityId)->where('province_id', $provinceId)->exists()) {
                        $validator->errors()->add('city_id', 'Kabupaten/kota tidak sesuai dengan provinsi yang dipilih.');
                    }
                }
            },
        ];
    }
}
