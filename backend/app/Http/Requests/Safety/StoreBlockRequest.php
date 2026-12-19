<?php

namespace App\Http\Requests\Safety;

use Illuminate\Foundation\Http\FormRequest;

class StoreBlockRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'blocked_user_id' => ['required', 'integer', 'exists:users,id', 'not_in:'.$this->user()?->id],
            'session_uuid' => ['nullable', 'uuid', 'exists:video_sessions,session_uuid'],
            'reason' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'blocked_user_id.not_in' => 'Anda tidak dapat memblokir akun sendiri.',
        ];
    }
}
