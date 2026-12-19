<?php

namespace App\Http\Requests\Auth;

use App\Models\City;
use App\Models\Province;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class SafetyVerificationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'date_of_birth' => ['required', 'date', 'before_or_equal:'.now()->subYears(18)->toDateString()],
            'accept_safety_policy' => ['required', 'accepted'],
            'country_id' => ['nullable', 'integer', 'exists:countries,id'],
            'province_id' => ['nullable', 'integer', 'exists:provinces,id'],
            'city_id' => ['nullable', 'integer', 'exists:cities,id'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                $countryId = $this->filled('country_id') ? $this->integer('country_id') : null;
                $provinceId = $this->filled('province_id') ? $this->integer('province_id') : null;
                $cityId = $this->filled('city_id') ? $this->integer('city_id') : null;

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

    public function messages(): array
    {
        return [
            'date_of_birth.before_or_equal' => 'Usia minimal untuk menggunakan fitur video chat adalah 18 tahun.',
            'accept_safety_policy.accepted' => 'Persetujuan kebijakan keamanan wajib dicentang.',
        ];
    }
}
