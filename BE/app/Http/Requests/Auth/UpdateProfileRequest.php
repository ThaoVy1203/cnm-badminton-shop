<?php

namespace App\Http\Requests\Auth;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $email = is_string($this->email) ? Str::lower(trim($this->email)) : $this->email;
        $phone = is_string($this->phone) ? trim($this->phone) : $this->phone;

        $this->merge([
            'name' => is_string($this->name) ? trim($this->name) : $this->name,
            'email' => $email === '' ? null : $email,
            'phone' => $phone === '' ? null : $phone,
            'dob' => $this->dob === '' ? null : $this->dob,
        ]);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $user = $this->user();
        $isSocialUser = $user && filled($user->provider);

        return [
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:20'],
            'email' => [
                $isSocialUser ? 'nullable' : 'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user?->id),
            ],
            'dob' => ['nullable', 'date'],
            'gender' => ['nullable', 'string', Rule::in(['male', 'female', 'other'])],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Vui lòng nhập họ và tên.',
            'email.required' => 'Vui lòng nhập địa chỉ email.',
            'email.email' => 'Địa chỉ email không hợp lệ.',
            'email.unique' => 'Email này đã được tài khoản khác sử dụng.',
            'dob.date' => 'Ngày sinh không hợp lệ.',
        ];
    }
}
