<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    /**
     * List recent admin notifications with unread count.
     */
    public function index(Request $request): JsonResponse
    {
        $limit = min(50, max(1, (int) $request->query('limit', 20)));

        $notifications = AdminNotification::query()
            ->orderBy('is_read')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit($limit)
            ->get();

        $unreadCount = AdminNotification::query()->where('is_read', false)->count();

        return response()->json([
            'data' => $notifications->map(fn (AdminNotification $item): array => $this->formatNotification($item))->values()->all(),
            'unread_count' => $unreadCount,
        ]);
    }

    /**
     * Mark a single notification as read.
     */
    public function markRead(int $id): JsonResponse
    {
        $notification = AdminNotification::query()->find($id);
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
            'unread_count' => AdminNotification::query()->where('is_read', false)->count(),
        ]);
    }

    /**
     * Mark all unread notifications as read.
     */
    public function markAllRead(): JsonResponse
    {
        AdminNotification::query()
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
     * Delete a notification.
     */
    public function destroy(int $id): JsonResponse
    {
        $notification = AdminNotification::query()->find($id);
        if (! $notification) {
            return response()->json([
                'message' => 'Không tìm thấy thông báo.',
            ], 404);
        }

        $notification->delete();

        return response()->json([
            'message' => 'Đã xóa thông báo.',
            'unread_count' => AdminNotification::query()->where('is_read', false)->count(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatNotification(AdminNotification $item): array
    {
        return [
            'id' => $item->id,
            'type' => $item->type,
            'title' => $item->title,
            'message' => $item->message,
            'target_tab' => $item->target_tab,
            'target_sub_path' => $item->target_sub_path,
            'is_read' => (bool) $item->is_read,
            'read_at' => $item->read_at?->toIso8601String(),
            'created_at' => $item->created_at?->toIso8601String(),
        ];
    }
}
