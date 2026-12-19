<?php

namespace App\Http\Requests\Safety;

use App\Enums\ReportReason;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'reported_user_id' => ['required', 'integer', 'exists:users,id', 'not_in:'.$this->user()?->id],
            'session_uuid' => ['nullable', 'uuid', 'exists:video_sessions,session_uuid'],
            'reason' => ['required', Rule::enum(ReportReason::class)],
            'description' => ['nullable', 'string', 'max:1000'],
            'also_block' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'reported_user_id.not_in' => 'Anda tidak dapat melaporkan akun sendiri.',
        ];
    }
}
