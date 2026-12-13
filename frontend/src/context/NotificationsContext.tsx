/**
 * Notifications for the signed-in user (all four roles).
 *
 * Source of truth is the backend (`/{role}/notifications`, see api/notifications.ts).
 * While that endpoint doesn't exist (404/405), we derive actionable alerts from the
 * role's existing endpoints so the bell is useful today. Read-state for derived
 * alerts is kept in localStorage.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ApiError, type AuthRole } from '../api/client'
import { notificationsApi, type AppNotification } from '../api/notifications'
import { finalGradeApi } from '../api/finalGrade'
import { dashboardApi } from '../api/dashboard'
import { supDashboardApi } from '../api/supervisor/dashboard'
import { committeeApi } from '../api/committee'
import { adminApi } from '../api/admin'
import { daysLeftLabel, toDate } from '../lib/format'
import { toast } from '../components/ui/Toast'
import type { DashboardResponse } from '../types/api'
import type { SupervisorDashboardResponse } from '../types/supervisor'

export type NotificationsSource = 'live' | 'derived'

interface NotificationsCtx {
  role:          AuthRole
  items:         AppNotification[]
  unreadCount:   number
  loading:       boolean
  source:        NotificationsSource
  refresh:       () => Promise<void>
  markRead:      (id: string) => void
  markAllRead:   () => void
}

const Ctx = createContext<NotificationsCtx | null>(null)

const POLL_MS = 60_000

/* ── derived-mode persistence ── */
const storeKey = (role: AuthRole, k: string) => `capstone-notif-${k}-${role}`
function loadJson<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? '') as T } catch { return fallback }
}
function saveJson(key: string, v: unknown) {
  try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* ignore */ }
}

type Draft = Omit<AppNotification, 'read_at' | 'created_at'> & { created_at?: string }

/** stamps derived items with a stable first-seen time and local read state */
function finalize(role: AuthRole, drafts: Draft[]): AppNotification[] {
  const seen = loadJson<Record<string, string>>(storeKey(role, 'seen'), {})
  const read = new Set(loadJson<string[]>(storeKey(role, 'read'), []))
  const now = new Date().toISOString()
  const out = drafts.map(d => {
    if (!seen[d.id]) seen[d.id] = d.created_at ?? now
    return { ...d, created_at: d.created_at ?? seen[d.id], read_at: read.has(d.id) ? seen[d.id] : null }
  })
  // forget ids that no longer exist so storage doesn't grow forever
  const alive = new Set(drafts.map(d => d.id))
  saveJson(storeKey(role, 'seen'), Object.fromEntries(Object.entries(seen).filter(([k]) => alive.has(k))))
  saveJson(storeKey(role, 'read'), [...read].filter(k => alive.has(k)))
  return out.sort((a, b) => +toDate(b.created_at) - +toDate(a.created_at))
}

function deriveStudent(d: DashboardResponse): Draft[] {
  const out: Draft[] = []
  if (d.has_team) {
    const pending = d.alerts.pending_join_requests ?? 0
    if (pending > 0) out.push({
      id: `jr-${pending}`, type: 'join_request', level: 'important',
      title: pending === 1 ? 'طلب انضمام جديد بانتظار ردّك' : `${pending} طلبات انضمام بانتظار ردّك`,
      body: `فريق «${d.team.name}»`, url: '/student/join-requests',
    })
    if (d.team.status === 'rejected') out.push({
      id: `team-rejected-${d.team.id}`, type: 'team', level: 'urgent',
      title: 'رفض المشرف تشكيل الفريق', body: d.team.rejection_reason, url: '/student/my-team',
    })
    const nd = d.next_deadline
    if (nd && !nd.is_submitted && nd.days_left <= 7) out.push({
      id: `dl-${nd.id}-${nd.days_left <= 1 ? 'last' : nd.days_left <= 3 ? 'soon' : 'week'}`,
      type: 'deadline', level: nd.days_left <= 2 ? 'urgent' : 'important',
      title: `موعد تسليم «${nd.title}» ${daysLeftLabel(nd.days_left)}`,
      body: 'لم يُرفع أي ملف بعد', url: `/student/reports/${nd.id}`,
    })
    if (d.my_tasks.overdue_count > 0) out.push({
      id: `tasks-overdue-${d.my_tasks.overdue_count}`, type: 'task', level: 'important',
      title: d.my_tasks.overdue_count === 1 ? 'لديك مهمة متأخرة' : `لديك ${d.my_tasks.overdue_count} مهام متأخرة`,
      body: 'راجع مهامك وحدّث حالتها', url: '/student/team/tasks',
    })
    for (const n of d.notes.latest) out.push({
      id: `note-${n.id}`, type: 'note', level: n.priority === 'urgent' ? 'urgent' : n.priority === 'important' ? 'important' : 'normal',
      title: n.title, body: `ملاحظة ${n.priority_label} من المشرف`,
      url: `/student/supervisor-notes/${n.id}`, created_at: n.created_at,
    })
  } else {
    for (const inv of d.invitations) out.push({
      id: `inv-${inv.id}`, type: 'join_request', level: 'important',
      title: `دعوة للانضمام إلى فريق «${inv.team}»`,
      body: inv.idea_title ?? inv.message, url: '/student/join-requests', created_at: inv.created_at,
    })
  }
  return out
}

function deriveSupervisor(d: SupervisorDashboardResponse): Draft[] {
  const out: Draft[] = []
  for (const t of d.teams_to_review.items) out.push({
    id: `review-${t.id}`, type: 'team', level: 'important',
    title: `فريق «${t.name}» بانتظار اعتمادك`, body: `${t.members} من ${t.capacity} أعضاء`,
    url: `/supervisor/teams/${t.id}`, created_at: t.created_at,
  })
  for (const s of d.pending_submissions.items) out.push({
    id: `sub-${s.id}`, type: 'submission', level: s.is_late ? 'important' : 'normal',
    title: `تسليم جديد من «${s.team.name}»`,
    body: `${s.deadline} · النسخة ${s.version}${s.is_late ? ' · متأخر' : ''}`,
    url: '/supervisor/submissions?status=pending', created_at: s.submitted_at,
  })
  for (const n of d.notes_awaiting_reply.items) out.push({
    id: `note-${n.id}-${n.last_reply_at}`, type: 'note', level: n.priority === 'urgent' ? 'urgent' : 'normal',
    title: `ردّ جديد على «${n.title}»`, body: `فريق «${n.team.name}»`,
    url: `/supervisor/notes/${n.id}`, created_at: n.last_reply_at,
  })
  for (const t of d.teams_need_attention.items) out.push({
    id: `attn-${t.id}-${t.reasons.length}-${t.overdue_tasks}`, type: 'team', level: 'urgent',
    title: `فريق «${t.name}» يحتاج متابعة`, body: t.reasons.join('، '),
    url: `/supervisor/teams/${t.id}`,
  })
  const nd = d.next_deadline
  if (nd && nd.days_left >= 0 && nd.days_left <= 7) out.push({
    id: `dl-${nd.id}-${nd.days_left <= 1 ? 'last' : 'week'}`, type: 'deadline',
    level: nd.days_left <= 2 ? 'important' : 'normal',
    title: `موعد «${nd.title}» ${daysLeftLabel(nd.days_left)}`,
    body: `سلّمت ${nd.teams_submitted} من ${nd.teams_total} فرق`, url: '/supervisor/calendar',
  })
  return out
}

async function deriveCommittee(): Promise<Draft[]> {
  const [ideas, evaluations, deadlines] = await Promise.all([
    committeeApi.ideas({ status: 'pending', my_vote: 'not_voted' }), committeeApi.evaluations(), committeeApi.deadlines(),
  ])
  const out: Draft[] = []
  for (const i of ideas.ideas) out.push({
    id: `idea-${i.id}`, type: 'system', level: 'normal',
    title: `فكرة تنتظر صوتك: «${i.title}»`, body: i.proposed_by ? `اقترحها ${i.proposed_by}` : i.field,
    url: `/committee/ideas/${i.id}`, created_at: i.created_at,
  })
  for (const t of evaluations.teams) if (!t.is_finalized && t.evaluated_by_me < t.members) out.push({
    id: `eval-${t.id}`, type: 'team', level: 'important',
    title: `فريق «${t.name}» ينتظر تقييمك`, body: `قيّمتَ ${t.evaluated_by_me} من ${t.members} طلاب`,
    url: `/committee/evaluations/${t.id}`,
  })
  for (const d of deadlines.deadlines) if (!d.is_past && d.days_left <= 7) out.push({
    id: `dl-${d.id}-${d.days_left <= 1 ? 'last' : 'week'}`, type: 'deadline', level: d.days_left <= 2 ? 'important' : 'normal',
    title: `موعد «${d.title}» ${daysLeftLabel(d.days_left)}`,
    body: d.stats ? `سلّم ${d.stats.teams_submitted} من ${d.stats.teams_total} فرق` : null, url: '/committee/deadlines',
  })
  return out
}

async function deriveAdmin(): Promise<Draft[]> {
  const [sup, terms] = await Promise.all([adminApi.supervisors({ registration_status: 'pending' }), adminApi.terms()])
  const out: Draft[] = sup.supervisors.map(s => ({
    id: `reg-${s.id}`, type: 'system', level: 'important',
    title: `طلب تسجيل مشرف: ${s.name}`, body: s.department,
    url: `/admin/supervisors?status=pending&id=${s.id}`, created_at: s.registered_at,
  }))
  if (!terms.current) out.push({
    id: 'no-term', type: 'system', level: 'urgent',
    title: 'لا يوجد فصل دراسي حالي', body: 'فعّل فصلاً حتى تعمل بقية البوابات', url: '/admin/terms',
  })
  return out
}

/** التنبيهات المشتقة لكل دور، إلى أن يتوفر /{role}/notifications */
const DERIVE: Record<AuthRole, () => Promise<Draft[]>> = {
  student:    async () => {
    const dash  = await dashboardApi.show()
    const grade = dash.has_team ? await finalGradeApi.show().catch(() => null) : null
    const out = deriveStudent(dash)
    if (grade?.is_published) out.push({
      id: `grade-${grade.final_grade.finalized_at}`, type: 'submission', level: 'important',
      title: 'اعتُمدت علامتك النهائية', body: 'افتح الصفحة لترى النتيجة والتفاصيل',
      url: '/student/final-grade', created_at: grade.final_grade.finalized_at ?? undefined,
    })
    return out
  },
  supervisor: async () => deriveSupervisor(await supDashboardApi.show()),
  committee:  deriveCommittee,
  admin:      deriveAdmin,
}

export function NotificationsProvider({ role, children }: { role: AuthRole; children: ReactNode }) {
  const [items, setItems]     = useState<AppNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [source, setSource]   = useState<NotificationsSource>('live')
  const [notLoaded, setNotLoaded] = useState(0)   // غير مقروءة فوق حد الباك، تُحسب في العدد فقط
  const liveMissing = useRef(false)
  const knownIds    = useRef<Set<string> | null>(null)

  const announce = useCallback((list: AppNotification[]) => {
    // toast newly-arrived unread items (not on the very first load)
    if (knownIds.current) {
      const fresh = list.filter(n => !n.read_at && !knownIds.current!.has(n.id))
      if (fresh.length === 1) {
        toast.info(fresh[0].title, { description: fresh[0].body ?? undefined })
      } else if (fresh.length > 1) {
        toast.info(`${fresh.length} إشعارات جديدة`)
      }
    }
    knownIds.current = new Set(list.map(n => n.id))
  }, [])

  const refresh = useCallback(async () => {
    try {
      if (!liveMissing.current) {
        try {
          const res = await notificationsApi.index(role)
          let list = res.notifications
          // غير مقروءة أقدم من آخر 30 إشعاراً: نجلبها كي لا تضيع
          if (res.unread_count > list.filter(n => !n.read_at).length) {
            const loaded = new Set(list.map(n => n.id))
            const older = (await notificationsApi.unread(role)).notifications
            list = [...list, ...older.filter(n => !loaded.has(n.id))]
          }
          setSource('live')
          setNotLoaded(Math.max(0, res.unread_count - list.filter(n => !n.read_at).length))
          setItems(list)
          announce(list)
          return
        } catch (e) {
          if (e instanceof ApiError && (e.status === 404 || e.status === 405)) liveMissing.current = true
          else throw e
        }
      }
      const list = finalize(role, await DERIVE[role]())
      setSource('derived')
      setNotLoaded(0)
      setItems(list)
      announce(list)
    } catch {
      /* network / auth hiccup: keep what we have */
    } finally {
      setLoading(false)
    }
  }, [role, announce])

  useEffect(() => {
    void refresh()
    const tick = () => { if (document.visibilityState === 'visible') void refresh() }
    const id = window.setInterval(tick, POLL_MS)
    window.addEventListener('focus', tick)
    return () => { window.clearInterval(id); window.removeEventListener('focus', tick) }
  }, [refresh])

  const markRead = useCallback((id: string) => {
    const now = new Date().toISOString()
    setItems(list => list.map(n => (n.id === id && !n.read_at ? { ...n, read_at: now } : n)))
    if (source === 'live') {
      notificationsApi.markRead(role, id).catch(() => { /* optimistic */ })
    } else {
      const key = storeKey(role, 'read')
      saveJson(key, [...new Set([...loadJson<string[]>(key, []), id])])
    }
  }, [role, source])

  const markAllRead = useCallback(() => {
    const now = new Date().toISOString()
    setNotLoaded(0)
    setItems(list => {
      if (source === 'derived') {
        const key = storeKey(role, 'read')
        saveJson(key, [...new Set([...loadJson<string[]>(key, []), ...list.map(n => n.id)])])
      }
      return list.map(n => (n.read_at ? n : { ...n, read_at: now }))
    })
    if (source === 'live') notificationsApi.markAllRead(role).catch(() => { /* optimistic */ })
  }, [role, source])

  const unreadCount = items.filter(n => !n.read_at).length + notLoaded

  const value = useMemo(
    () => ({ role, items, unreadCount, loading, source, refresh, markRead, markAllRead }),
    [role, items, unreadCount, loading, source, refresh, markRead, markAllRead],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useNotifications() {
  return useContext(Ctx)
}
