/**
 * Notifications API — frontend contract.
 *
 * ⚠ Backend not implemented yet. Expected endpoints (same shape for all roles):
 *
 *   GET   /{role}/notifications?limit=30
 *         → { notifications: AppNotification[], unread_count: number }
 *   PATCH /{role}/notifications/{id}/read      → { message: string }
 *   POST  /{role}/notifications/read-all       → { message: string, unread_count: 0 }
 *
 *   role = student | supervisor | committee | admin
 *
 * Laravel: `php artisan notifications:table`, then a Notification class per event
 * using the `database` channel whose toArray() returns { type, title, body, url }.
 * The controller maps each DatabaseNotification row to AppNotification below.
 *
 * Until those exist, NotificationsContext falls back to alerts derived from the
 * dashboard endpoint (see deriveStudent / deriveSupervisor there).
 */
import { request } from './client'
import type { AuthRole } from './client'

export type NotificationType =
  | 'join_request'     // طلب انضمام / دعوة
  | 'team'             // قبول، رفض، اعتماد الفريق، انضمام عضو
  | 'note'             // ملاحظة جديدة من المشرف / رد
  | 'task'             // مهمة أُسندت / تغيّرت حالتها
  | 'deadline'         // موعد تسليم قريب / فات
  | 'submission'       // تسليم جديد / تقييم / إرجاع للتعديل
  | 'idea'             // قرار على فكرة مقترحة
  | 'system'

export interface AppNotification {
  id:         string
  type:       NotificationType
  title:      string
  body:       string | null
  /** in-app path, e.g. /student/supervisor-notes/12 */
  url:        string | null
  /** optional emphasis */
  level?:     'normal' | 'important' | 'urgent'
  read_at:    string | null
  created_at: string
}

export interface NotificationsResponse {
  notifications: AppNotification[]
  unread_count:  number
}

export const notificationsApi = {
  index: (role: AuthRole, limit = 30) =>
    request<NotificationsResponse>(`/${role}/notifications?limit=${limit}`),

  /** غير المقروءة فقط (100 هو الحد الأعلى في الباك) */
  unread: (role: AuthRole) =>
    request<NotificationsResponse>(`/${role}/notifications?unread=1&limit=100`),

  markRead: (role: AuthRole, id: string) =>
    request<{ message: string }>(`/${role}/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' }),

  markAllRead: (role: AuthRole) =>
    request<{ message: string; unread_count: number }>(`/${role}/notifications/read-all`, { method: 'POST' }),
}
