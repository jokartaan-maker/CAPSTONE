/**
 * Command palette — Ctrl/⌘ + K from anywhere inside the app.
 * Searches pages, quick actions and live data (ideas, teams, tasks, notes, submissions).
 * Open it programmatically with: window.dispatchEvent(new Event(OPEN_PALETTE_EVENT))
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import type { AuthRole } from '../../api/client'
import { ideasApi } from '../../api/ideas'
import { teamsApi } from '../../api/teams'
import { tasksApi } from '../../api/tasks'
import { notesApi } from '../../api/notes'
import { deadlinesApi } from '../../api/deadlines'
import { supTeamsApi } from '../../api/supervisor/teams'
import { supNotesApi } from '../../api/supervisor/notes'
import { supSubmissionsApi } from '../../api/supervisor/submissions'
import { committeeApi } from '../../api/committee'
import { adminApi } from '../../api/admin'
import { useTheme } from '../../context/ThemeContext'
import { normalizeAr, formatDate, parseDate } from '../../lib/format'
import { safeLogout } from '../../lib/unsaved'
import { startTour } from '../tour/events'
import { Icon, type IconName } from './icons'
import './CommandPalette.css'

export const OPEN_PALETTE_EVENT = 'capstone:open-palette'

type Group = 'مؤخراً' | 'الصفحات' | 'إجراءات' | 'المواعيد' | 'الأفكار' | 'الفرق' | 'المهام' | 'الملاحظات' | 'التسليمات' | 'المشرفون' | 'الطلاب'
const GROUP_ORDER: Group[] = ['مؤخراً', 'الصفحات', 'إجراءات', 'المواعيد', 'المهام', 'الملاحظات', 'التسليمات', 'الفرق', 'الأفكار', 'المشرفون', 'الطلاب']

interface Cmd {
  id:        string
  group:     Group
  title:     string
  subtitle?: string
  icon:      IconName
  keywords?: string
  /** navigate target — commands with a path are remembered in "recent" */
  path?:     string
  run?:      () => void
  badge?:    string
}

const PAGES: Record<AuthRole, Omit<Cmd, 'group'>[]> = {
  student: [
    { id: 'p-dash',   title: 'نظرة عامة',          icon: 'home',     path: '/student/dashboard',        keywords: 'الرئيسية لوحة dashboard home' },
    { id: 'p-cal',    title: 'التقويم والمواعيد',   icon: 'calendar', path: '/student/calendar',         keywords: 'تقويم موعد تسليم calendar deadline' },
    { id: 'p-ideas',  title: 'بنك الأفكار',         icon: 'bulb',     path: '/student/ideas',            keywords: 'افكار مشاريع ideas' },
    { id: 'p-mine',   title: 'أفكاري',              icon: 'bulb',     path: '/student/my-ideas',         keywords: 'اقتراح فكرة my ideas' },
    { id: 'p-expl',   title: 'استكشاف الفرق',       icon: 'compass',  path: '/student/teams/explore',    keywords: 'فرق انضمام teams explore' },
    { id: 'p-team',   title: 'فريقي',               icon: 'users',    path: '/student/my-team',          keywords: 'فريق اعضاء team' },
    { id: 'p-jr',     title: 'طلبات الانضمام',      icon: 'inbox',    path: '/student/join-requests',    keywords: 'دعوات طلبات requests' },
    { id: 'p-tasks',  title: 'مهام الفريق',         icon: 'task',     path: '/student/team/tasks',       keywords: 'مهام tasks todo' },
    { id: 'p-rep',    title: 'التقارير والملفات',   icon: 'file',     path: '/student/reports',          keywords: 'تقرير تقارير تسليم ملفات رفع reports upload' },
    { id: 'p-notes',  title: 'ملاحظات المشرف',      icon: 'message',  path: '/student/supervisor-notes', keywords: 'ملاحظات مشرف notes' },
    { id: 'p-grade',  title: 'علامتي النهائية',     icon: 'grade',    path: '/student/final-grade',      keywords: 'علامة نتيجة ناجح راسب grade result' },
    { id: 'p-acc',    title: 'حسابي والإشعارات',    icon: 'user',     path: '/student/account',          keywords: 'حساب ملف شخصي كلمة المرور اشعارات account profile' },
  ],
  supervisor: [
    { id: 'p-dash',   title: 'نظرة عامة',          icon: 'home',     path: '/supervisor/dashboard',     keywords: 'الرئيسية لوحة dashboard' },
    { id: 'p-cal',    title: 'التقويم والمواعيد',   icon: 'calendar', path: '/supervisor/calendar',      keywords: 'تقويم موعد calendar deadline' },
    { id: 'p-teams',  title: 'فرقي',                icon: 'users',    path: '/supervisor/teams',         keywords: 'فرق teams اعتماد' },
    { id: 'p-subs',   title: 'التسليمات',           icon: 'upload',   path: '/supervisor/submissions',   keywords: 'تسليمات تقييم ملفات submissions grade' },
    { id: 'p-notes',  title: 'ملاحظاتي',            icon: 'message',  path: '/supervisor/notes',         keywords: 'ملاحظات notes' },
    { id: 'p-prof',   title: 'ملفي الشخصي',         icon: 'user',     path: '/supervisor/profile',       keywords: 'حساب كلمة المرور profile' },
  ],
  committee: [
    { id: 'p-dash',   title: 'نظرة عامة',          icon: 'home',     path: '/committee/dashboard',      keywords: 'الرئيسية لوحة dashboard' },
    { id: 'p-ideas',  title: 'مراجعة الأفكار',      icon: 'bulb',     path: '/committee/ideas',          keywords: 'افكار تصويت اعتماد رفض ideas vote' },
    { id: 'p-eval',   title: 'تقييم العروض',        icon: 'grade',    path: '/committee/evaluations',    keywords: 'علامات تقييم نهائية evaluations grades' },
    { id: 'p-dl',     title: 'مراحل التسليم',       icon: 'calendar', path: '/committee/deadlines',      keywords: 'مواعيد تسليم علامة deadlines' },
    { id: 'p-prof',   title: 'ملفي الشخصي',         icon: 'user',     path: '/committee/profile',        keywords: 'حساب كلمة المرور profile' },
  ],
  admin: [
    { id: 'p-dash',   title: 'نظرة عامة',          icon: 'home',     path: '/admin/dashboard',          keywords: 'الرئيسية لوحة dashboard' },
    { id: 'p-stats',  title: 'الإحصائيات',          icon: 'chart',    path: '/admin/statistics',         keywords: 'تقارير نتائج علامات تصدير statistics' },
    { id: 'p-sup',    title: 'المشرفون',            icon: 'users',    path: '/admin/supervisors',        keywords: 'مشرف تسجيل قبول رفض supervisors' },
    { id: 'p-stu',    title: 'الطلاب',              icon: 'users',    path: '/admin/students',           keywords: 'طالب حسابات students' },
    { id: 'p-com',    title: 'أعضاء اللجنة',        icon: 'shield',   path: '/admin/committee',          keywords: 'لجنة رئيس عضو committee' },
    { id: 'p-terms',  title: 'الفصول الدراسية',     icon: 'calendar', path: '/admin/terms',              keywords: 'فصل سنة دراسية terms' },
    { id: 'p-prof',   title: 'ملفي الشخصي',         icon: 'user',     path: '/admin/profile',            keywords: 'حساب كلمة المرور profile' },
  ],
}

const PLACEHOLDER: Record<AuthRole, string> = {
  student:    'ابحث عن صفحة، فكرة، فريق، مهمة…',
  supervisor: 'ابحث عن صفحة، فريق، ملاحظة، تسليم…',
  committee:  'ابحث عن صفحة، فكرة، فريق، موعد…',
  admin:      'ابحث عن صفحة، مشرف، طالب…',
}

const RECENT_KEY = (role: AuthRole) => `capstone-palette-recent-${role}`
const CACHE_MS = 2 * 60_000

async function loadData(role: AuthRole): Promise<Cmd[]> {
  const out: Cmd[] = []
  const settle = <T,>(p: Promise<T>) => p.then(v => v, () => null)

  if (role === 'student') {
    const [ideas, teams, tasks, notes, deadlines] = await Promise.all([
      settle(ideasApi.index()), settle(teamsApi.explore()), settle(tasksApi.index()), settle(notesApi.index()),
      settle(deadlinesApi.index()),
    ])
    deadlines?.deadlines.forEach(d => out.push({
      id: `dl-${d.id}`, group: 'المواعيد', icon: 'upload', title: d.title,
      subtitle: `${formatDate(parseDate(d.due_at))} · ${d.status_label}`,
      badge: !d.is_past && d.status === 'not_submitted' && d.days_left <= 7 ? `متبقٍ ${d.days_left} يوم` : undefined,
      keywords: 'تسليم موعد', path: `/student/reports/${d.id}`,
    }))
    ideas?.ideas.forEach(i => out.push({
      id: `idea-${i.id}`, group: 'الأفكار', icon: 'bulb', title: i.title,
      subtitle: `${i.code} · ${i.field}`, keywords: `${i.tags.join(' ')} ${i.supervisor ?? ''}`,
      path: `/student/ideas/${i.id}`,
    }))
    teams?.teams.forEach(t => out.push({
      id: `team-${t.id}`, group: 'الفرق', icon: 'users', title: t.name,
      subtitle: [t.idea?.title, `${t.members}/${t.capacity}`].filter(Boolean).join(' · '),
      keywords: `${t.leader ?? ''} ${t.supervisor ?? ''}`, path: '/student/teams/explore',
    }))
    tasks?.tasks.forEach(t => out.push({
      id: `task-${t.id}`, group: 'المهام', icon: 'task', title: t.title,
      subtitle: [t.status_label, t.assignee?.name, t.due_date].filter(Boolean).join(' · '),
      badge: t.is_overdue ? 'متأخرة' : undefined, path: '/student/team/tasks',
    }))
    notes?.notes.forEach(n => out.push({
      id: `note-${n.id}`, group: 'الملاحظات', icon: 'message', title: n.title,
      subtitle: `${n.priority_label} · ${n.status_label}`, keywords: n.body,
      path: `/student/supervisor-notes/${n.id}`,
    }))
  } else if (role === 'committee') {
    const [ideas, evaluations, deadlines] = await Promise.all([
      settle(committeeApi.ideas()), settle(committeeApi.evaluations()), settle(committeeApi.deadlines()),
    ])
    deadlines?.deadlines.forEach(d => out.push({
      id: `dl-${d.id}`, group: 'المواعيد', icon: 'calendar', title: d.title,
      subtitle: `${formatDate(parseDate(d.due_at))} · ${d.max_score} علامة`, keywords: 'تسليم موعد', path: '/committee/deadlines',
    }))
    ideas?.ideas.forEach(i => out.push({
      id: `idea-${i.id}`, group: 'الأفكار', icon: 'bulb', title: i.title,
      subtitle: `${i.code} · ${i.status_label}`, keywords: `${i.field} ${i.proposed_by ?? ''} ${i.supervisor ?? ''}`,
      badge: i.status === 'pending' && !i.my_vote ? 'تنتظر صوتك' : undefined, path: `/committee/ideas/${i.id}`,
    }))
    evaluations?.teams.forEach(t => out.push({
      id: `team-${t.id}`, group: 'الفرق', icon: 'users', title: t.name,
      subtitle: t.is_finalized ? 'العلامات معتمدة' : `قيّمتَ ${t.evaluated_by_me} من ${t.members}`,
      keywords: `تقييم ${t.supervisor ?? ''}`, path: `/committee/evaluations/${t.id}`,
    }))
  } else if (role === 'admin') {
    const [supervisors, students] = await Promise.all([settle(adminApi.supervisors()), settle(adminApi.students())])
    supervisors?.supervisors.forEach(s => out.push({
      id: `sup-${s.id}`, group: 'المشرفون', icon: 'user', title: s.name,
      subtitle: `${s.department} · ${s.registration_status_label}`, keywords: `${s.email} ${s.employee_number}`,
      badge: s.registration_status === 'pending' ? 'طلب معلّق' : undefined, path: `/admin/supervisors?id=${s.id}`,
    }))
    students?.students.forEach(s => out.push({
      id: `stu-${s.id}`, group: 'الطلاب', icon: 'user', title: s.name,
      subtitle: `${s.university_number} · ${s.major}`, keywords: s.email, path: `/admin/students?id=${s.id}`,
    }))
  } else {
    const [teams, notes, subs] = await Promise.all([
      settle(supTeamsApi.index()), settle(supNotesApi.index()), settle(supSubmissionsApi.index()),
    ])
    teams?.teams.forEach(t => out.push({
      id: `team-${t.id}`, group: 'الفرق', icon: 'users', title: t.name,
      subtitle: `${t.idea.title} · ${t.status_label}`, keywords: `${t.leader ?? ''} ${t.idea.code}`,
      path: `/supervisor/teams/${t.id}`,
    }))
    notes?.notes.forEach(n => out.push({
      id: `note-${n.id}`, group: 'الملاحظات', icon: 'message', title: n.title,
      subtitle: `${n.team.name} · ${n.status_label}`, keywords: n.body, path: `/supervisor/notes/${n.id}`,
    }))
    subs?.submissions.forEach(s => out.push({
      id: `sub-${s.id}`, group: 'التسليمات', icon: 'upload', title: `${s.deadline.title} — ${s.team.name}`,
      subtitle: `${s.original_name} · ${s.status_label}`, badge: s.status === 'pending' ? 'بانتظار التقييم' : undefined,
      path: `/supervisor/submissions?status=${s.status}`,
    }))
  }
  return out
}

function score(c: Cmd, tokens: string[]): number {
  if (!tokens.length) return 1
  const title = normalizeAr(c.title)
  const hay = `${title} ${normalizeAr(c.subtitle ?? '')} ${normalizeAr(c.keywords ?? '')}`
  let s = 0
  for (const t of tokens) {
    if (!hay.includes(t)) return 0
    s += title.startsWith(t) ? 6 : title.includes(t) ? 4 : 1
  }
  return s
}

function Highlight({ text, q }: { text: string; q: string }) {
  const nq = normalizeAr(q)
  if (!nq || normalizeAr(text).length !== text.length) return <>{text}</>
  const i = normalizeAr(text).indexOf(nq)
  if (i < 0) return <>{text}</>
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + nq.length)}</mark>{text.slice(i + nq.length)}</>
}

export function CommandPalette({ role, onLogout }: { role: AuthRole; onLogout: () => void }) {
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const [open, setOpen]       = useState(false)
  const [q, setQ]             = useState('')
  const [active, setActive]   = useState(0)
  const [data, setData]       = useState<Cmd[]>([])
  const [loading, setLoading] = useState(false)
  const loadedAt = useRef(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef  = useRef<HTMLDivElement>(null)

  /* open / close */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K' || e.code === 'KeyK')) {
        e.preventDefault()
        setOpen(o => !o)
      }
    }
    const onOpen = () => setOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener(OPEN_PALETTE_EVENT, onOpen)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener(OPEN_PALETTE_EVENT, onOpen) }
  }, [])

  useEffect(() => {
    if (!open) return
    setQ(''); setActive(0)
    requestAnimationFrame(() => inputRef.current?.focus())
    if (Date.now() - loadedAt.current > CACHE_MS) {
      setLoading(true)
      loadData(role).then(d => { setData(d); loadedAt.current = Date.now() }).finally(() => setLoading(false))
    }
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [open, role])

  const recentIds = useMemo<string[]>(() => {
    if (!open) return []
    try { return JSON.parse(localStorage.getItem(RECENT_KEY(role)) ?? '[]') } catch { return [] }
  }, [open, role])

  const commands = useMemo<Cmd[]>(() => {
    const pages: Cmd[] = PAGES[role].map(p => ({ ...p, group: 'الصفحات' }))
    const actions: Cmd[] = [
      { id: 'a-theme', group: 'إجراءات', icon: theme === 'dark' ? 'sparkle' : 'moon',
        title: theme === 'dark' ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي',
        keywords: 'ثيم وضع ليلي نهاري داكن فاتح dark light theme', run: () => toggleTheme() },
      { id: 'a-refresh', group: 'إجراءات', icon: 'refresh', title: 'تحديث نتائج البحث',
        keywords: 'تحديث refresh', run: () => { loadedAt.current = 0; setOpen(false); setTimeout(() => setOpen(true), 50) } },
      { id: 'a-tour', group: 'إجراءات', icon: 'compass', title: 'جولة تعريفية',
        keywords: 'شرح مساعدة tour help guide', run: startTour },
      { id: 'a-logout', group: 'إجراءات', icon: 'logout', title: 'تسجيل الخروج',
        keywords: 'خروج logout signout', run: () => void safeLogout(onLogout) },
    ]
    return [...pages, ...actions, ...data]
  }, [role, theme, toggleTheme, onLogout, data])

  const results = useMemo(() => {
    const tokens = normalizeAr(q).split(/\s+/).filter(Boolean)
      .map(t => (t.length > 3 && t.startsWith('ال') ? t.slice(2) : t))
    if (!tokens.length) {
      const byId = new Map(commands.map(c => [c.id, c]))
      const recent = recentIds.map(id => byId.get(id)).filter(Boolean).map(c => ({ ...c!, group: 'مؤخراً' as Group }))
      const recentSet = new Set(recentIds)
      return [
        ...recent.slice(0, 4),
        ...commands.filter(c => (c.group === 'الصفحات' || c.group === 'إجراءات') && !recentSet.has(c.id)),
      ]
    }
    const scored = commands
      .map(c => ({ c, s: score(c, tokens) }))
      .filter(x => x.s > 0)
      .sort((a, b) => b.s - a.s)
    const perGroup = new Map<Group, number>()
    const out: Cmd[] = []
    for (const { c } of scored) {
      const n = perGroup.get(c.group) ?? 0
      if (n >= 6) continue
      perGroup.set(c.group, n + 1)
      out.push(c)
    }
    return out.sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group))
  }, [q, commands, recentIds])

  useEffect(() => { setActive(0) }, [q])
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const execute = useCallback((c: Cmd) => {
    setOpen(false)
    if (c.path) {
      try {
        const key = RECENT_KEY(role)
        const prev: string[] = JSON.parse(localStorage.getItem(key) ?? '[]')
        localStorage.setItem(key, JSON.stringify([c.id, ...prev.filter(x => x !== c.id)].slice(0, 6)))
      } catch { /* ignore */ }
      navigate(c.path)
    }
    c.run?.()
  }, [navigate, role])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, results.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter' && results[active]) { e.preventDefault(); execute(results[active]) }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false) }
  }

  if (!open) return null

  let lastGroup: Group | null = null
  return createPortal(
    <div className="cp-overlay" onMouseDown={e => { if (e.target === e.currentTarget) setOpen(false) }}>
      <div className="cp-box" role="dialog" aria-modal="true" aria-label="البحث السريع" onKeyDown={onKeyDown}>
        <div className="cp-search">
          <Icon name="search" size={19} />
          <input
            ref={inputRef}
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder={PLACEHOLDER[role]}
            aria-label="بحث"
            aria-controls="cp-list"
            aria-activedescendant={results[active] ? `cp-${results[active].id}` : undefined}
            spellCheck={false}
          />
          {loading && <span className="cp-spin" aria-label="جارٍ التحميل" />}
          <kbd className="cp-esc" onClick={() => setOpen(false)}>Esc</kbd>
        </div>

        <div className="cp-list" id="cp-list" role="listbox" ref={listRef}>
          {results.length === 0 && loading ? (
            <div className="cp-empty">
              <span className="cp-spin" />
              <strong>جارٍ البحث في بياناتك…</strong>
            </div>
          ) : results.length === 0 ? (
            <div className="cp-empty">
              <Icon name="search" size={26} />
              <strong>لا توجد نتائج لـ «{q}»</strong>
              <span>جرّب كلمة أخرى أو ابحث باسم الصفحة</span>
            </div>
          ) : results.map((c, i) => {
            const header = c.group !== lastGroup ? c.group : null
            lastGroup = c.group
            return (
              <div key={`${c.group}-${c.id}`}>
                {header && <div className="cp-group">{header}</div>}
                <div
                  id={`cp-${c.id}`}
                  role="option"
                  aria-selected={i === active}
                  data-idx={i}
                  className={`cp-item${i === active ? ' is-active' : ''}`}
                  onMouseMove={() => setActive(i)}
                  onClick={() => execute(c)}
                >
                  <span className="cp-item-icon"><Icon name={c.icon} size={16} /></span>
                  <span className="cp-item-main">
                    <span className="cp-item-title"><Highlight text={c.title} q={q} /></span>
                    {c.subtitle && <span className="cp-item-sub">{c.subtitle}</span>}
                  </span>
                  {c.badge && <span className="cp-item-badge">{c.badge}</span>}
                  <span className="cp-item-enter"><Icon name="corner" size={14} /></span>
                </div>
              </div>
            )
          })}
        </div>

        <div className="cp-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> للتنقل</span>
          <span><kbd>Enter</kbd> للفتح</span>
          <span><kbd>Esc</kbd> للإغلاق</span>
          <span className="cp-foot-brand"><kbd>Ctrl</kbd><kbd>K</kbd></span>
        </div>
      </div>
    </div>,
    document.body,
  )
}

/** Header trigger: looks like a search field, opens the palette. */
export function SearchTrigger() {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
  return (
    <button
      type="button"
      className="cp-trigger"
      onClick={() => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT))}
      aria-label="بحث سريع"
      title="بحث سريع"
    >
      <Icon name="search" size={16} />
      <span className="cp-trigger-text">بحث سريع…</span>
      <span className="cp-trigger-keys"><kbd>{isMac ? '⌘' : 'Ctrl'}</kbd><kbd>K</kbd></span>
    </button>
  )
}
