<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

#[Fillable([
    'key',
    'title',
    'description',
    'is_enabled',
])]
class EmailTemplate extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_enabled' => 'boolean',
        ];
    }

    /**
     * Check whether an automated email template is enabled in Admin settings.
     * Defaults to true when the template row has not been seeded yet.
     */
    public static function isEnabled(string $key): bool
    {
        $template = self::query()->where('key', $key)->first();

        return $template ? (bool) $template->is_enabled : true;
    }

    /**
     * Send a plain-text automated email when the corresponding template is enabled.
     */
    public static function dispatchIfEnabled(
        string $key,
        ?string $toEmail,
        string $subject,
        string $body,
    ): bool {
        if (! filled($toEmail) || ! self::isEnabled($key)) {
            return false;
        }

        try {
            Mail::raw($body, function ($message) use ($toEmail, $subject): void {
                $message->to(trim($toEmail))->subject($subject);
            });

            return true;
        } catch (\Throwable $e) {
            Log::warning("Automated email [{$key}] failed to send.", [
                'email' => $toEmail,
                'error' => $e->getMessage(),
            ]);

            return false;
        }
    }
}
