<?php

namespace App\Http\Requests\Admin;

use App\Enums\ModerationAction;
use App\Enums\ReportStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReviewReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status' => ['required', Rule::enum(ReportStatus::class)],
            'action_taken' => ['required', Rule::enum(ModerationAction::class)],
            'moderator_notes' => ['nullable', 'string', 'max:1000'],
            'suspended_until' => ['nullable', 'date', 'after:now', 'required_if:action_taken,suspended'],
        ];
    }
}
