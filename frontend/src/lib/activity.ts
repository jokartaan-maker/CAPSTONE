/* ════════════════════════════════════════
   سجل نشاط الفريق (Timeline)
   يُبنى في الواجهة من بيانات الـ endpoints الموجودة: الفريق، المهام، التسليمات، الملاحظات.
   لا يحتاج أي endpoint جديد في الخادم.
════════════════════════════════════════ */

import { tasksApi } from '../api/tasks'
import { teamsApi } from '../api/teams'
import { deadlinesApi } from '../api/deadlines'
import { notesApi } from '../api/notes'
import { supTasksApi } from '../api/supervisor/tasks'
import { supSubmissionsApi } from '../api/supervisor/submissions'
import { supNotesApi } from '../api/supervisor/notes'
import type { SupTeamDetail } from '../types/supervisor'
import { toDate } from './format'

export type ActivityKind =
  | 'team_created' | 'member_joined' | 'team_approved' | 'team_rejected'
  | 'task_created' | 'task_done'
  | 'submission' | 'graded' | 'returned'
  | 'note' | 'note_resolved'

export interface ActivityEvent {
  id:       string
  kind:     ActivityKind
  /** "YYYY-MM-DD" أو "YYYY-MM-DD HH:mm:ss" كما يرجعها الخادم */
  at:       string
  /** التاريخ بدون وقت (بعض الحقول يرجعها الخادم تاريخاً فقط) */
  dateOnly: boolean
  /** من قام بالفعل (إن كان معروفاً) */
  actor?:   string
  title:    string
  detail?:  string
  /** رابط داخل الواجهة لمزيد من التفاصيل */
  to?:      string
}


const ev = (e: Omit<ActivityEvent, 'dateOnly'>): ActivityEvent =>
  ({ ...e, dateOnly: /^\d{4}-\d{2}-\d{2}$/.test(e.at) })

/** الأحدث أولاً */
export function sortEvents(events: ActivityEvent[]): ActivityEvent[] {
  return [...events].sort((a, b) => toDate(b.at).getTime() - toDate(a.at).getTime())
}

/* ── أجزاء مشتركة بين الطالب والمشرف ── */

interface TaskLike {
  id: number; title: string; created_at: string; completed_at: string | null
  assignee: { name: string } | null; created_by: { name: string; type: string } | null
}
function taskEvents(tasks: TaskLike[], link: string): ActivityEvent[] {
  const out: ActivityEvent[] = []
  for (const t of tasks) {
    out.push(ev({
      id: `task-c-${t.id}`, kind: 'task_created', at: t.created_at,
      actor: t.created_by?.name, title: `أضاف مهمة «${t.title}»`,
      detail: t.created_by?.type === 'supervisor' ? 'مهمة من المشرف' : undefined, to: link,
    }))
    if (t.completed_at) out.push(ev({
      id: `task-d-${t.id}`, kind: 'task_done', at: t.completed_at,
      actor: t.assignee?.name, title: `أُنجزت مهمة «${t.title}»`, to: link,
    }))
  }
  return out
}

interface SubmissionLike {
  id: number; version: number; original_name: string; submitted_at: string; is_late: boolean
  graded_at: string | null; grade: number | string | null; returned_at: string | null; return_reason: string | null
}
function submissionEvents(
  subs: SubmissionLike[], deadlineTitle: string, uploader: (s: SubmissionLike) => string | undefined,
  grader: (s: SubmissionLike) => string | undefined, maxScore: number | null, link: string,
): ActivityEvent[] {
  const out: ActivityEvent[] = []
  for (const s of subs) {
    out.push(ev({
      id: `sub-${s.id}`, kind: 'submission', at: s.submitted_at, actor: uploader(s),
      title: `رفع الإصدار ${s.version} من «${deadlineTitle}»`,
      detail: s.original_name + (s.is_late ? ' · متأخر' : ''), to: link,
    }))
    if (s.graded_at) out.push(ev({
      id: `sub-g-${s.id}`, kind: 'graded', at: s.graded_at, actor: grader(s),
      title: `قيّم المشرف «${deadlineTitle}»`,
      detail: s.grade !== null ? `العلامة ${s.grade}${maxScore ? ` / ${maxScore}` : ''}` : undefined, to: link,
    }))
    if (s.returned_at) out.push(ev({
      id: `sub-r-${s.id}`, kind: 'returned', at: s.returned_at,
      title: `أعاد المشرف «${deadlineTitle}» للتعديل`, detail: s.return_reason ?? undefined, to: link,
    }))
  }
  return out
}

interface NoteLike { id: number; title: string; created_at: string; resolved_at: string | null }
function noteEvents(
  notes: NoteLike[], author: (n: NoteLike) => string | undefined,
  resolver: (n: NoteLike) => string | undefined, link: (n: NoteLike) => string,
): ActivityEvent[] {
  const out: ActivityEvent[] = []
  for (const n of notes) {
    out.push(ev({ id: `note-${n.id}`, kind: 'note', at: n.created_at, actor: author(n), title: `ملاحظة جديدة: «${n.title}»`, to: link(n) }))
    if (n.resolved_at) out.push(ev({
      id: `note-r-${n.id}`, kind: 'note_resolved', at: n.resolved_at, actor: resolver(n),
      title: `حُلّت الملاحظة «${n.title}»`, to: link(n),
    }))
  }
  return out
}

/* ════════ جهة الطالب ════════ */
export async function loadStudentActivity(): Promise<ActivityEvent[]> {
  const [teamRes, tasksRes, deadlinesRes, notesRes] = await Promise.all([
    teamsApi.myTeam(),
    tasksApi.index().catch(() => null),
    deadlinesApi.index().catch(() => null),
    notesApi.index().catch(() => null),
  ])
  const team = teamRes.team
  if (!team) return []

  const out: ActivityEvent[] = []
  out.push(ev({ id: 'team', kind: 'team_created', at: team.created_at, title: `أُنشئ الفريق «${team.name}»`, to: '/student/my-team' }))
  for (const m of team.team_members) {
    if (m.role_key === 'leader' && m.joined_at === team.created_at) continue   // القائد المؤسس: حدث الإنشاء يكفي
    out.push(ev({ id: `member-${m.id}`, kind: 'member_joined', at: m.joined_at, actor: m.name, title: 'انضم إلى الفريق', to: '/student/my-team' }))
  }
  if (team.reviewed_at && (team.status === 'active' || team.status === 'rejected')) {
    out.push(ev({
      id: 'review', kind: team.status === 'active' ? 'team_approved' : 'team_rejected', at: team.reviewed_at,
      actor: team.supervisor?.name, title: team.status === 'active' ? 'اعتمد المشرف الفريق' : 'رفض المشرف اعتماد الفريق',
      detail: team.status === 'rejected' ? team.rejection_reason ?? undefined : undefined, to: '/student/my-team',
    }))
  }

  if (tasksRes) out.push(...taskEvents(tasksRes.tasks, '/student/team/tasks'))

  // كل إصدارات التسليم: طلب تفاصيل لكل مرحلة فيها تسليمات
  if (deadlinesRes) {
    const withSubs = deadlinesRes.deadlines.filter(d => d.versions_count > 0)
    const details = await Promise.all(withSubs.map(d => deadlinesApi.show(d.id).catch(() => null)))
    for (const res of details) {
      if (!res) continue
      const d = res.deadline
      out.push(...submissionEvents(d.versions ?? [], d.title,
        s => (s as { uploaded_by?: { name: string } | null }).uploaded_by?.name,
        s => (s as { graded_by?: string | null }).graded_by ?? undefined,
        d.max_score, `/student/reports/${d.id}`))
    }
  }

  if (notesRes) out.push(...noteEvents(notesRes.notes,
    n => (n as { supervisor?: string | null }).supervisor ?? undefined,
    n => (n as { resolved_by?: string | null }).resolved_by ?? undefined,
    n => `/student/supervisor-notes/${n.id}`))

  return sortEvents(out)
}

/* ════════ جهة المشرف (فريق واحد) ════════ */
export async function loadSupervisorTeamActivity(team: SupTeamDetail, supervisorName?: string): Promise<ActivityEvent[]> {
  const [tasksRes, subsRes, notesRes] = await Promise.all([
    supTasksApi.index(team.id).catch(() => null),
    supSubmissionsApi.index({ team_id: team.id }).catch(() => null),
    supNotesApi.index({ team_id: team.id }).catch(() => null),
  ])

  const out: ActivityEvent[] = []
  out.push(ev({ id: 'team', kind: 'team_created', at: team.created_at, title: `أُنشئ الفريق «${team.name}»` }))
  for (const m of team.members) {
    if (m.role === 'leader' && m.joined_at === team.created_at) continue
    out.push(ev({ id: `member-${m.id}`, kind: 'member_joined', at: m.joined_at, actor: m.name, title: 'انضم إلى الفريق' }))
  }
  if (team.reviewed_at && (team.status === 'active' || team.status === 'rejected')) {
    out.push(ev({
      id: 'review', kind: team.status === 'active' ? 'team_approved' : 'team_rejected', at: team.reviewed_at,
      actor: supervisorName, title: team.status === 'active' ? 'اعتمدتَ الفريق' : 'رفضتَ اعتماد الفريق',
      detail: team.status === 'rejected' ? team.rejection_reason ?? undefined : undefined,
    }))
  }

  if (tasksRes) out.push(...taskEvents(tasksRes.tasks, `/supervisor/teams/${team.id}/tasks`))

  // القائمة ترجع آخر إصدار لكل مرحلة؛ التفاصيل ترجع كل الإصدارات
  if (subsRes) {
    const details = await Promise.all(subsRes.submissions.map(s =>
      s.version > 1 ? supSubmissionsApi.show(s.id).then(r => r.versions).catch(() => [s]) : Promise.resolve([s])))
    for (const versions of details) {
      if (versions.length === 0) continue
      const dl = versions[0].deadline
      out.push(...submissionEvents(versions, dl.title,
        s => (s as { uploaded_by?: string | null }).uploaded_by ?? undefined,
        () => supervisorName, dl.max_score, '/supervisor/submissions'))
    }
  }

  if (notesRes) out.push(...noteEvents(notesRes.notes,
    () => supervisorName,
    n => (n as { resolved_by?: { name: string } | null }).resolved_by?.name,
    n => `/supervisor/notes/${n.id}`))

  return sortEvents(out)
}
