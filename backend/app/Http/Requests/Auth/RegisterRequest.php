<?php

namespace App\Http\Requests\Auth;

use App\Enums\MatchingScope;
use App\Models\City;
use App\Models\Province;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\Validator;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:100'],
            'username' => ['required', 'string', 'min:3', 'max:50', 'regex:/^[a-zA-Z0-9._-]+$/', 'unique:users,username'],
            'email' => ['required', 'string', 'email:rfc', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
            'date_of_birth' => ['required', 'date', 'before_or_equal:'.now()->subYears(18)->toDateString()],
            'accept_safety_policy' => ['required', 'accepted'],
            'country_id' => ['required', 'integer', 'exists:countries,id'],
            'province_id' => ['nullable', 'integer', 'exists:provinces,id'],
            'city_id' => ['nullable', 'integer', 'exists:cities,id'],
            'preferred_scope' => ['nullable', Rule::enum(MatchingScope::class)],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                $countryId = $this->integer('country_id');
                $provinceId = $this->filled('province_id') ? $this->integer('province_id') : null;
                $cityId = $this->filled('city_id') ? $this->integer('city_id') : null;

                if ($provinceId !== null) {
                    $validProvince = Province::where('id', $provinceId)
                        ->where('country_id', $countryId)
                        ->exists();

                    if (! $validProvince) {
                        $validator->errors()->add('province_id', 'Provinsi tidak sesuai dengan negara yang dipilih.');
                    }
                }

                if ($cityId !== null) {
                    if ($provinceId === null) {
                        $validator->errors()->add('province_id', 'Provinsi wajib dipilih jika memilih kabupaten/kota.');
                    } else {
                        $validCity = City::where('id', $cityId)
                            ->where('province_id', $provinceId)
                            ->exists();

                        if (! $validCity) {
                            $validator->errors()->add('city_id', 'Kabupaten/kota tidak sesuai dengan provinsi yang dipilih.');
                        }
                    }
                }
            },
        ];
    }

    public function messages(): array
    {
        return [
            'date_of_birth.before_or_equal' => 'Pengguna harus berusia minimal 18 tahun untuk menggunakan platform ini.',
            'accept_safety_policy.accepted' => 'Anda wajib menyetujui kebijakan keamanan dan pedoman komunitas.',
        ];
    }
}
