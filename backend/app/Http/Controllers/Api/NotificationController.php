<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\NotificationIndexRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;

// إشعارات المستخدم الحالي: Controller واحد للأدوار الأربعة
// $request->user() هو صاحب الإشعارات (طالب أو مشرف أو عضو لجنة أو مدير)
class NotificationController extends Controller
{
    // GET /api/{role}/notifications?limit=30&unread=
    public function index(NotificationIndexRequest $request): JsonResponse
    {
        $user  = $request->user();
        $limit = (int) ($request->validated('limit') ?? 30);

        $notifications = $user->notifications()               // الأحدث أولاً (جاهزة من Laravel)
            ->when($request->boolean('unread'), fn ($q) => $q->whereNull('read_at'))
            ->limit($limit)
            ->get()
            ->map(fn (DatabaseNotification $n) => $this->format($n))
            ->values();

        return response()->json([
            'notifications' => $notifications,
            'unread_count'  => $user->unreadNotifications()->count(),
        ]);
    }

    // PATCH /api/{role}/notifications/{id}/read
    public function markRead(Request $request, string $id): JsonResponse
    {
        // البحث داخل إشعارات المستخدم نفسه فقط: إشعار غيره ← 404
        $notification = $request->user()->notifications()->find($id);

        if (! $notification) {
            return response()->json(['message' => 'الإشعار غير موجود'], 404);
        }

        $notification->markAsRead();

        return response()->json([
            'message'      => 'تم تعليم الإشعار كمقروء',
            'unread_count' => $request->user()->unreadNotifications()->count(),
        ]);
    }

    // POST /api/{role}/notifications/read-all
    public function markAllRead(Request $request): JsonResponse
    {
        $count = $request->user()->unreadNotifications()->update(['read_at' => now()]);

        return response()->json([
            'message'      => $count > 0 ? "تم تعليم {$count} إشعار كمقروء" : 'لا توجد إشعارات غير مقروءة',
            'unread_count' => 0,
        ]);
    }

    // الشكل المتوقع في الواجهة (frontend/src/api/notifications.ts)
    private function format(DatabaseNotification $n): array
    {
        return [
            'id'         => $n->id,
            'type'       => $n->data['type'] ?? 'system',
            'title'      => $n->data['title'] ?? '',
            'body'       => $n->data['body'] ?? null,
            'url'        => $n->data['url'] ?? null,
            'level'      => $n->data['level'] ?? 'normal',
            'read_at'    => $n->read_at?->toDateTimeString(),
            'created_at' => $n->created_at?->toDateTimeString(),
        ];
    }
}
