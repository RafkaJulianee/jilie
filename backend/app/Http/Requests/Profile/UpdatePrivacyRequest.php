<?php

namespace App\Http\Requests\Profile;

use Illuminate\Foundation\Http\FormRequest;

class UpdatePrivacyRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'show_country' => ['sometimes', 'boolean'],
            'show_province' => ['sometimes', 'boolean'],
            'show_city' => ['sometimes', 'boolean'],
            'allow_text_chat' => ['sometimes', 'boolean'],
        ];
    }
}
