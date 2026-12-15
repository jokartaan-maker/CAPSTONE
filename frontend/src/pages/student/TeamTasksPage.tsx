import { useEffect, useState, type DragEvent } from 'react'
import { Link } from 'react-router-dom'
import './TeamTasksPage.css'
import { tasksApi } from '../../api/tasks'
import { teamsApi } from '../../api/teams'
import { ApiError, toFieldErrors } from '../../api/client'
import type { Task, TaskSummary, TaskStatus, TaskPriority, StoreTaskPayload, UpdateTaskPayload, MyTeamMember } from '../../types/api'
import { HeaderBrand } from '../../components/ui/HeaderBrand'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import { CustomSelect } from '../../components/ui/controls'
import { FilterSelect } from '../../components/ui/Dropdown'
import { useToastMessage } from '../../components/ui/Toast'

import { CountUp } from '../../components/ui/CountUp'
import { DoneCheck } from '../../components/ui/DoneCheck'
import { EmptyState } from '../../components/ui/EmptyState'
import { formatDayMonth, todayKey } from '../../lib/format'
import { DateField } from '../../components/ui/DateField'
import { deleteWithUndo, useHidden } from '../../lib/undo'
import { withoutTasks } from '../../lib/tasks'
const STATUS_COLS: { key: TaskStatus; label: string; cls: string }[] = [
  { key: 'todo',        label: 'قيد الانتظار',  cls: 'todo'        },
  { key: 'in_progress', label: 'جارٍ التنفيذ',   cls: 'in_progress' },
  { key: 'done',        label: 'مكتملة',          cls: 'done'        },
]

const PRIORITY_MAP: Record<TaskPriority, { label: string; cls: string }> = {
  low:    { label: 'منخفضة', cls: 'low'    },
  medium: { label: 'متوسطة', cls: 'medium' },
  high:   { label: 'عالية',  cls: 'high'   },
}

/* صلاحيات المستخدم الحالي على المهام (مطابقة لـ TaskController في الخادم) */
interface TaskPerms {
  isLeader: boolean
}

/** مهمة أنشأها المشرف: القائد يغيّر حالتها فقط، ولا يعدّلها ولا يحذفها */
const bySupervisor = (t: Task) => t.created_by?.type === 'supervisor'

function TaskCard({ task, perms, justDone, onStatusChange, onEdit, onDelete, dnd }: {
  task: Task
  perms: TaskPerms
  justDone: boolean
  onStatusChange: (id: number, status: TaskStatus) => void
  onEdit: (task: Task) => void
  onDelete: (id: number) => void
  /** سحب وإفلات بين الأعمدة (في عرض الأعمدة فقط) */
  dnd?: { dragging: boolean; onDragStart: (id: number) => void; onDragEnd: () => void }
}) {
  const p = PRIORITY_MAP[task.priority]
  const isOverdue = task.is_overdue && task.status !== 'done'
  const canChangeStatus = perms.isLeader || task.is_mine
  const canManage       = perms.isLeader && !bySupervisor(task)

  return (
    <div
      className={`tt-task${isOverdue ? ' overdue' : ''}${dnd && canChangeStatus ? ' draggable' : ''}${dnd?.dragging ? ' dragging' : ''}`}
      draggable={!!dnd && canChangeStatus}
      onDragStart={dnd && canChangeStatus ? e => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', String(task.id))
        dnd.onDragStart(task.id)
      } : undefined}
      onDragEnd={dnd?.onDragEnd}
      title={dnd && canChangeStatus ? 'اسحب المهمة لعمود آخر لتغيير حالتها' : undefined}
    >
      <div className="tt-task-head">
        {task.status === 'done' && <DoneCheck draw={justDone} />}
        <span className={`tt-priority ${p.cls}`}>{p.label}</span>
        {isOverdue && <span className="tt-overdue-badge">متأخرة</span>}
        {bySupervisor(task) && <span className="tt-sup-badge">من المشرف</span>}
      </div>
      <div className="tt-task-title">{task.title}</div>
      {task.description && <div className="tt-task-desc">{task.description}</div>}
      <div className="tt-task-meta">
        {task.assignee && (
          <span className="tt-assignee">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
            </svg>
            {task.is_mine ? 'مسندة إليّ' : task.assignee.name}
          </span>
        )}
        {task.due_date && (
          <span className={`tt-due${isOverdue ? ' overdue' : ''}`}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
            </svg>
            {formatDayMonth(task.due_date)}
          </span>
        )}
      </div>
      <div className="tt-task-footer">
        {canChangeStatus ? (
          <CustomSelect
            id={`task-status-${task.id}`}
            label="" ariaLabel={`حالة «${task.title}»`}
            value={task.status}
            onChange={v => onStatusChange(task.id, v as TaskStatus)}
            options={[
              { value: 'todo',        label: 'قيد الانتظار' },
              { value: 'in_progress', label: 'جارٍ التنفيذ' },
              { value: 'done',        label: 'مكتملة' },
            ]}
            className="tt-status-custom"
          />
        ) : (
          <span className={`tt-status-readonly ${task.status}`}>{task.status_label}</span>
        )}
        {canManage && (
          <div className="tt-task-actions">
            <button className="tt-edit-btn" onClick={() => onEdit(task)} title="تعديل">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>
              </svg>
            </button>
            <button className="tt-delete-btn" onClick={() => onDelete(task.id)} title="حذف">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
                <path d="M10 11v6M14 11v6M9 6V4h6v2"/>
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/* ── نافذة إضافة / تعديل مهمة ── */
function TaskFormModal({ task, members, onClose, onSaved }: {
  /** موجودة = تعديل، غير موجودة = إضافة */
  task?: Task
  members: MyTeamMember[]
  onClose: () => void
  onSaved: (message: string) => void
}) {
  const isEdit = !!task
  const [title,       setTitle]       = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [priority,    setPriority]    = useState<TaskPriority>(task?.priority ?? 'medium')
  const [dueDate,     setDueDate]     = useState(task?.due_date ?? '')
  const [assignee,    setAssignee]    = useState(task?.assignee ? String(task.assignee.id) : '')
  const [submitting,  setSubmitting]  = useState(false)
  const [error,       setError]       = useState('')
  const [err,         setErr]         = useState<Record<string,string>>({})

  const today = todayKey()

  const handleSubmit = async () => {
    const t = title.trim()
    if (t.length < 3) { setErr({ title: 'عنوان المهمة يجب أن يكون 3 أحرف على الأقل' }); return }
    setSubmitting(true); setError(''); setErr({})
    const assignedTo = assignee ? Number(assignee) : null
    try {
      if (isEdit && task) {
        const payload: UpdateTaskPayload = {
          title:       t,
          description: description.trim() || null,
          priority,
          assigned_to: assignedTo,
        }
        // الخادم يرفض تاريخاً سابقاً لليوم، فلا نرسل التاريخ إلا إذا تغيّر
        if ((dueDate || null) !== (task.due_date ?? null)) payload.due_date = dueDate || null
        const res = await tasksApi.update(task.id, payload)
        onSaved(res.message || 'تم تعديل المهمة')
      } else {
        const payload: StoreTaskPayload = {
          title:       t,
          description: description.trim() || undefined,
          priority,
          due_date:    dueDate || undefined,
          assigned_to: assignedTo,
        }
        const res = await tasksApi.store(payload)
        onSaved(res.message || 'تمت إضافة المهمة')
      }
    } catch (e) {
      if (e instanceof ApiError) {
        setErr(toFieldErrors(e.errors))
        setError(e.message)
      } else {
        setError(isEdit ? 'تعذّر تعديل المهمة' : 'تعذّر إضافة المهمة')
      }
    } finally { setSubmitting(false) }
  }

  return (
    <Modal title={isEdit ? 'تعديل المهمة' : 'إضافة مهمة جديدة'} onClose={onClose} onSubmit={() => void handleSubmit()}
      footer={<>
        <button type="button" className="btn btn-ghost" onClick={onClose}>إلغاء</button>
        <Button loading={submitting} type="submit">{isEdit ? 'حفظ التعديلات' : 'إضافة المهمة'}</Button>
      </>}>
      {error && <Alert variant="error">{error}</Alert>}
      <div className="field">
        <label className="field-label">العنوان <span className="req">*</span></label>
        <input className={`control no-icon${err.title?' has-error':''}`}
          placeholder="وصف المهمة بإيجاز"
          maxLength={150}
          value={title} onChange={e => setTitle(e.target.value)} />
        {err.title && <span className="field-error">{err.title}</span>}
      </div>
      <div className="field">
        <label className="field-label">وصف (اختياري)</label>
        <textarea className={`control no-icon${err.description?' has-error':''}`} rows={3}
          placeholder="تفاصيل إضافية..."
          maxLength={2000}
          value={description} onChange={e => setDescription(e.target.value)} />
        {err.description && <span className="field-error">{err.description}</span>}
      </div>
      <div className="field">
        <CustomSelect
          id="task-assignee"
          label="المسؤول عن المهمة"
          value={assignee}
          onChange={v => setAssignee(v)}
          options={[
            { value: '', label: 'بدون مسؤول' },
            ...members.map(m => ({ value: String(m.id), label: m.is_me ? `${m.name} (أنا)` : m.name })),
          ]}
        />
        {err.assigned_to && <span className="field-error">{err.assigned_to}</span>}
      </div>
      <div className="tt-modal-row">
        <div className="field" style={{flex:1}}>
          <CustomSelect
            id="task-priority"
            label="الأولوية"
            value={priority}
            onChange={v => setPriority(v as TaskPriority)}
            options={[
              { value: 'low',    label: '🟢 منخفضة' },
              { value: 'medium', label: '🟡 متوسطة' },
              { value: 'high',   label: '🔴 عالية'  },
            ]}
          />
        </div>
        <div className="field" style={{flex:1}}>
          <DateField label="تاريخ الاستحقاق" value={dueDate} onChange={setDueDate}
            min={today} error={err.due_date} placeholder="بدون موعد" />
        </div>
      </div>
    </Modal>
  )
}

export function TeamTasksPage() {
  const isHidden = useHidden()
  const [allTasks,   setTasks]   = useState<Task[]>([])
  const [rawSummary, setSummary] = useState<TaskSummary | null>(null)
  const tasks   = allTasks.filter(t => !isHidden(`task-${t.id}`))
  const summary = rawSummary && withoutTasks(rawSummary, allTasks.filter(t => isHidden(`task-${t.id}`)))
  const [loading,  setLoading] = useState(true)
  const [error,    setError]   = useState('')
  const [,      setMsg]     = useToastMessage()
  const [showAdd,  setShowAdd] = useState(false)
  const [editing,  setEditing] = useState<Task | null>(null)
  const [filter,   setFilter]  = useState<'all' | TaskStatus>('all')
  const [isLeader, setIsLeader] = useState(false)
  const [members,  setMembers] = useState<MyTeamMember[]>([])

  const [assignee, setAssignee] = useState('')
  const [justDone, setJustDone] = useState<number | null>(null)

  const load = async (a = assignee) => {
    setLoading(true); setError('')
    try {
      const [res, teamRes] = await Promise.all([tasksApi.index({ assignee: a || undefined }), teamsApi.myTeam()])
      setTasks(res.tasks)
      setSummary(res.summary)
      setIsLeader(teamRes.team?.is_leader ?? false)
      setMembers(teamRes.team?.team_members ?? [])
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحميل المهام')
    } finally { setLoading(false) }
  }

  useEffect(() => { void load() }, [])

  const handleStatusChange = async (id: number, status: TaskStatus) => {
    const before = tasks.find(t => t.id === id)
    if (!before || before.status === status) return
    // تحديث فوري في الواجهة (المهمة تنتقل لعمودها مباشرة)، والتراجع إذا رفض الخادم
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status } : t))
    if (status === 'done') { setJustDone(id); setTimeout(() => setJustDone(d => d === id ? null : d), 1000) }
    try {
      const res = await tasksApi.updateStatus(id, { status })
      setTasks(prev => prev.map(t => t.id === id ? res.task : t))
      if (res.summary) setSummary(res.summary)
    } catch (err) {
      setTasks(prev => prev.map(t => t.id === id ? before : t))
      setError(err instanceof ApiError ? err.message : 'تعذّر التحديث')
    }
  }

  /* ── سحب وإفلات ── */
  const [dragId,  setDragId]  = useState<number | null>(null)
  const [overCol, setOverCol] = useState<TaskStatus | null>(null)

  const dropOn = (status: TaskStatus) => (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const id = Number(e.dataTransfer.getData('text/plain')) || dragId
    setOverCol(null); setDragId(null)
    if (id) void handleStatusChange(id, status)
  }

  const handleDelete = (id: number) => {
    const task = tasks.find(t => t.id === id)
    deleteWithUndo({
      key: `task-${id}`, message: `حُذفت «${task?.title ?? 'المهمة'}»`,
      commit: () => tasksApi.destroy(id),
      onDone: () => { setTasks(prev => prev.filter(t => t.id !== id)); return load() },
    })
  }

  const onSaved = (message: string) => {
    setShowAdd(false); setEditing(null)
    setMsg(message)
    void load()
  }

  const perms: TaskPerms = { isLeader }

  const isLoading = loading
  const filtered  = filter === 'all' ? tasks : tasks.filter(t => t.status === filter)

  return (
    <div className="db-wrap">
      {showAdd && <TaskFormModal members={members} onClose={() => setShowAdd(false)} onSaved={onSaved} />}
      {editing && <TaskFormModal task={editing} members={members} onClose={() => setEditing(null)} onSaved={onSaved} />}

      <header className="db-topbar">
        <div className="db-topbar-breadcrumb">
          <Link to="/student/dashboard">مساحة الطالب</Link>
          <span className="db-topbar-sep">/</span>
          <span className="db-topbar-current">مهام الفريق</span>
        </div>
        <HeaderBrand />
      </header>

      <div className="db-body">
        <div className="db-body-inner">

          <div className="db-page-head">
            <h1 className="db-page-title">مهام الفريق</h1>
            <p className="db-page-sub">تتبع مهام فريقك وتحديث حالتها. يمكنك سحب المهمة بين الأعمدة لتغيير حالتها.</p>
          </div>

          {error && <Alert variant="error">{error}</Alert>}

          {/* Summary */}
          {summary && (
            <div className="tt-summary">
              {[
                { label: 'المجموع',       val: summary.total,       cls: '' },
                { label: 'قيد الانتظار', val: summary.todo,        cls: 'todo' },
                { label: 'جارٍ التنفيذ', val: summary.in_progress, cls: 'in_progress' },
                { label: 'مكتملة',        val: summary.done,        cls: 'done' },
                { label: 'متأخرة',         val: summary.overdue,     cls: 'overdue' },
              ].map(s => (
                <div key={s.label} className={`tt-summary-card${s.cls?' '+s.cls:''}`}>
                  <div className="tt-summary-val"><CountUp value={s.val} /></div>
                  <div className="tt-summary-label">{s.label}</div>
                </div>
              ))}
            </div>
          )}

          {summary && summary.total > 0 && (
            <div className="sup-task-progress-card tt-progress">
              <div className="sup-task-progress-pct"><CountUp value={summary.progress} />%</div>
              <div className="et-progress-track" role="img" aria-label={`أُنجز ${summary.progress}% من المهام`}>
                <div className="et-progress-fill" style={{ width: `${summary.progress}%`, background: 'var(--primary)' }} />
              </div>
              <div className="sup-task-progress-label">الإنجاز</div>
            </div>
          )}

          {/* Toolbar */}
          <div className="tt-toolbar">
            <div className="ideas-tabs">
              {[
                { key:'all' as const,         label:'الكل' },
                { key:'todo' as TaskStatus,        label:'قيد الانتظار' },
                { key:'in_progress' as TaskStatus, label:'جارٍ التنفيذ' },
                { key:'done' as TaskStatus,        label:'مكتملة' },
              ].map(f => (
                <button key={f.key}
                  className={`idea-tab${filter===f.key?' idea-tab-active':''}`}
                  onClick={() => setFilter(f.key)}>
                  {f.label}
                </button>
              ))}
            </div>
            <div className="filter-row">
            <FilterSelect label="المسؤول" value={assignee} onChange={v => { setAssignee(v); void load(v) }}
              options={[{ value: 'me', label: 'أنا' }, { value: 'none', label: 'بلا مسؤول' }, ...members.map(m => ({ value: String(m.id), label: m.name }))]} />
            {isLeader && <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
              إضافة مهمة
            </button>}
            </div>
          </div>

          {isLoading ? (
            <div className="tt-columns">
              {STATUS_COLS.map(col => (
                <div key={col.key} className={`tt-col tt-col-${col.cls}`}>
                  <div className="tt-col-title">{col.label}</div>
                  {[1,2].map(i => (
                    <div key={i} className="tt-task">
                      <div className="skel-block" style={{width:'70%',height:13,borderRadius:4,marginBottom:8}}/>
                      <div className="skel-block" style={{width:'90%',height:10,borderRadius:4}}/>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState card art="tasks"
              title={assignee ? 'لا توجد مهام مطابقة' : filter === 'all' ? 'لا توجد مهام بعد' : 'لا توجد مهام بهذه الحالة'}
              text={assignee ? 'اختر مسؤولاً آخر.' : filter === 'all'
                ? (isLeader ? 'قسّم المشروع إلى مهام صغيرة وأسندها لأعضاء الفريق.' : 'عندما يضيف القائد أو المشرف مهاماً ستظهر هنا.')
                : 'جرّب تبويباً آخر.'}
              action={assignee ? { label: 'عرض كل المهام', onClick: () => { setAssignee(''); setFilter('all'); void load('') } } : filter === 'all' && isLeader
                ? { label: 'إضافة أول مهمة', onClick: () => setShowAdd(true) }
                : filter !== 'all' ? { label: 'عرض كل المهام', onClick: () => setFilter('all') } : undefined} />
          ) : filter !== 'all' ? (
            <div className="tt-flat-list">
              {filtered.map(t => (
                <TaskCard key={t.id} task={t} perms={perms} justDone={justDone === t.id} onStatusChange={handleStatusChange} onEdit={setEditing} onDelete={handleDelete} />
              ))}
            </div>
          ) : (
            <div className="tt-columns">
              {STATUS_COLS.map(col => {
                const colTasks = tasks.filter(t => t.status === col.key)
                return (
                  <div key={col.key}
                    className={`tt-col tt-col-${col.cls}${dragId !== null ? ' drop-ready' : ''}${overCol === col.key ? ' drop-over' : ''}`}
                    onDragOver={dragId !== null ? e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (overCol !== col.key) setOverCol(col.key) } : undefined}
                    onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOverCol(c => c === col.key ? null : c) }}
                    onDrop={dragId !== null ? dropOn(col.key) : undefined}
                  >
                    <div className="tt-col-title">
                      {col.label}
                      <span className="tt-col-count">{colTasks.length}</span>
                    </div>
                    {colTasks.length === 0 ? (
                      <div className="tt-col-empty">{dragId !== null ? 'أفلت المهمة هنا' : 'لا توجد مهام'}</div>
                    ) : (
                      colTasks.map(t => (
                        <TaskCard key={t.id} task={t} perms={perms} justDone={justDone === t.id} onStatusChange={handleStatusChange} onEdit={setEditing} onDelete={handleDelete}
                          dnd={{ dragging: dragId === t.id, onDragStart: setDragId, onDragEnd: () => { setDragId(null); setOverCol(null) } }} />
                      ))
                    )}
                  </div>
                )
              })}
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
