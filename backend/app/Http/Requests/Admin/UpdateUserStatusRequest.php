<?php

namespace App\Http\Requests\Admin;

use App\Enums\AccountStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'account_status' => ['required', Rule::enum(AccountStatus::class)],
            'suspended_until' => ['nullable', 'date', 'after:now', 'required_if:account_status,suspended'],
            'ban_reason' => ['nullable', 'string', 'max:1000', 'required_if:account_status,suspended,banned'],
        ];
    }
}
