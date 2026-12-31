<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\UserNotification;
use App\Models\UserNotificationPreference;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    /**
     * List the authenticated customer's notifications and preferences.
     */
    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $notifications = UserNotification::query()
            ->where('user_id', $userId)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(50)
            ->get();

        $unreadCount = UserNotification::query()
            ->where('user_id', $userId)
            ->where('is_read', false)
            ->count();

        $prefs = UserNotificationPreference::query()
            ->where('user_id', $userId)
            ->first();

        return response()->json([
            'data' => $notifications->map(fn (UserNotification $item): array => $this->formatNotification($item))->values()->all(),
            'unread_count' => $unreadCount,
            'preferences' => [
                'order_status' => $prefs ? (bool) $prefs->order_status : true,
                'payment_confirm' => $prefs ? (bool) $prefs->payment_confirm : true,
            ],
        ]);
    }

    /**
     * Mark one notification belonging to the customer as read.
     */
    public function markRead(Request $request, int $id): JsonResponse
    {
        $userId = $request->user()->id;

        $notification = UserNotification::query()
            ->where('user_id', $userId)
            ->find($id);

        if (! $notification) {
            return response()->json([
                'message' => 'Không tìm thấy thông báo.',
            ], 404);
        }

        if (! $notification->is_read) {
            $notification->update([
                'is_read' => true,
                'read_at' => now(),
            ]);
        }

        return response()->json([
            'message' => 'Đã đánh dấu đã đọc.',
            'data' => $this->formatNotification($notification->fresh()),
            'unread_count' => UserNotification::query()
                ->where('user_id', $userId)
                ->where('is_read', false)
                ->count(),
        ]);
    }

    /**
     * Mark all unread notifications belonging to the customer as read.
     */
    public function markAllRead(Request $request): JsonResponse
    {
        UserNotification::query()
            ->where('user_id', $request->user()->id)
            ->where('is_read', false)
            ->update([
                'is_read' => true,
                'read_at' => now(),
            ]);

        return response()->json([
            'message' => 'Đã đánh dấu tất cả thông báo là đã đọc.',
            'unread_count' => 0,
        ]);
    }

    /**
     * Update the customer's notification preferences.
     */
    public function updatePreferences(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'order_status' => ['required', 'boolean'],
            'payment_confirm' => ['required', 'boolean'],
        ]);

        $prefs = UserNotificationPreference::updateOrCreate(
            ['user_id' => $request->user()->id],
            [
                'order_status' => (bool) $validated['order_status'],
                'payment_confirm' => (bool) $validated['payment_confirm'],
            ]
        );

        return response()->json([
            'message' => 'Đã lưu tùy chọn nhận thông báo.',
            'preferences' => [
                'order_status' => (bool) $prefs->order_status,
                'payment_confirm' => (bool) $prefs->payment_confirm,
            ],
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatNotification(UserNotification $item): array
    {
        return [
            'id' => $item->id,
            'category' => $item->category,
            'title' => $item->title,
            'body' => $item->body,
            'target_order_code' => $item->target_order_code,
            'target_product_id' => $item->target_product_id,
            'is_read' => (bool) $item->is_read,
            'read_at' => $item->read_at?->toIso8601String(),
            'created_at' => $item->created_at?->toIso8601String(),
        ];
    }
}
