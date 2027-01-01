<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\EmailCampaign;
use App\Models\EmailTemplate;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;
use Throwable;

class EmailController extends Controller
{
    /**
     * List automatic email templates, recent campaigns, and real customer audience sizes.
     */
    public function index(): JsonResponse
    {
        $templates = EmailTemplate::query()->orderBy('id')->get();
        $campaigns = EmailCampaign::query()
            ->with('sender:id,name,email')
            ->orderByDesc('sent_at')
            ->orderByDesc('id')
            ->limit(20)
            ->get();

        $allCustomersCount = $this->targetQuery('all_customers')->count();
        $monthCustomersCount = $this->targetQuery('active_month_customers')->count();

        return response()->json([
            'data' => [
                'templates' => $templates->map(fn (EmailTemplate $tpl): array => $this->formatTemplate($tpl))->values()->all(),
                'campaigns' => $campaigns->map(fn (EmailCampaign $campaign): array => $this->formatCampaign($campaign))->values()->all(),
                'target_groups' => [
                    [
                        'key' => 'all_customers',
                        'label' => "Tất cả khách hàng có email ({$allCustomersCount} khách hàng)",
                        'count' => $allCustomersCount,
                    ],
                    [
                        'key' => 'active_month_customers',
                        'label' => "Khách hàng đã mua trong tháng ({$monthCustomersCount} khách hàng)",
                        'count' => $monthCustomersCount,
                    ],
                ],
            ],
        ]);
    }

    /**
     * Toggle or update an automatic email template's enabled state.
     */
    public function toggleTemplate(Request $request, int $id): JsonResponse
    {
        $template = EmailTemplate::query()->find($id);
        if (! $template) {
            return response()->json([
                'message' => 'Không tìm thấy mẫu email.',
            ], 404);
        }

        $validated = $request->validate([
            'is_enabled' => ['sometimes', 'boolean'],
        ]);

        $nextEnabled = array_key_exists('is_enabled', $validated)
            ? (bool) $validated['is_enabled']
            : ! $template->is_enabled;

        $template->update(['is_enabled' => $nextEnabled]);

        return response()->json([
            'message' => $nextEnabled ? 'Đã bật mẫu email tự động.' : 'Đã tắt mẫu email tự động.',
            'data' => $this->formatTemplate($template->fresh()),
        ]);
    }

    /**
     * Send a promotional email campaign to the chosen customer group and log it.
     */
    public function sendCampaign(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'target_group' => ['required', 'string', Rule::in(['all_customers', 'active_month_customers'])],
            'subject' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string', 'max:5000'],
        ], [
            'target_group.required' => 'Vui lòng chọn nhóm người nhận.',
            'target_group.in' => 'Nhóm người nhận không hợp lệ.',
            'subject.required' => 'Vui lòng nhập tiêu đề email.',
            'body.required' => 'Vui lòng nhập nội dung email.',
        ]);

        $recipients = $this->targetQuery($validated['target_group'])
            ->pluck('email')
            ->filter()
            ->unique()
            ->values();

        $subject = trim($validated['subject']);
        $body = trim($validated['body']);
        $deliveredCount = 0;

        foreach ($recipients as $email) {
            try {
                Mail::raw($body, function ($message) use ($email, $subject): void {
                    $message->to((string) $email)->subject($subject);
                });
                $deliveredCount++;
            } catch (Throwable $e) {
                Log::warning('Failed to send campaign email to recipient.', [
                    'email' => $email,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        $campaign = EmailCampaign::create([
            'target_group' => $validated['target_group'],
            'subject' => $subject,
            'body' => $body,
            'recipients_count' => $deliveredCount,
            'sent_by' => $request->user()?->id,
            'sent_at' => now(),
        ]);

        $campaign->load('sender:id,name,email');

        return response()->json([
            'message' => $deliveredCount > 0
                ? "Đã gửi chiến dịch email tới {$deliveredCount} khách hàng."
                : 'Đã lưu chiến dịch (hiện chưa có khách hàng phù hợp có địa chỉ email).',
            'data' => $this->formatCampaign($campaign),
        ], 201);
    }

    private function targetQuery(string $targetGroup)
    {
        $query = User::query()
            ->where('role', 'customer')
            ->where('status', 'active')
            ->whereNotNull('email')
            ->where('email', '!=', '');

        if ($targetGroup === 'active_month_customers') {
            $startOfMonth = now()->startOfMonth();
            $endOfMonth = now()->endOfMonth();

            $query->whereHas('orders', function ($q) use ($startOfMonth, $endOfMonth): void {
                $q->where('status', '!=', 'cancelled')
                    ->whereBetween('placed_at', [$startOfMonth, $endOfMonth]);
            });
        }

        return $query;
    }

    /**
     * @return array<string, mixed>
     */
    private function formatTemplate(EmailTemplate $template): array
    {
        return [
            'id' => $template->id,
            'key' => $template->key,
            'title' => $template->title,
            'description' => $template->description ?? '',
            'is_enabled' => (bool) $template->is_enabled,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formatCampaign(EmailCampaign $campaign): array
    {
        return [
            'id' => $campaign->id,
            'target_group' => $campaign->target_group,
            'target_group_label' => $campaign->target_group === 'active_month_customers'
                ? 'Khách hàng mua trong tháng'
                : 'Tất cả khách hàng',
            'subject' => $campaign->subject,
            'body' => $campaign->body,
            'recipients_count' => (int) $campaign->recipients_count,
            'sent_by_name' => $campaign->sender?->name ?? 'Quản trị viên',
            'sent_at' => $campaign->sent_at?->toIso8601String(),
        ];
    }
}
