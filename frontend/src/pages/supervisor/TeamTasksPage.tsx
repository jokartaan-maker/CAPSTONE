import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import './TeamTasksPage.css'
import { supTasksApi } from '../../api/supervisor/tasks'
import { supTeamsApi }  from '../../api/supervisor/teams'
import { ApiError }     from '../../api/client'
import type { SupTask, SupTaskSummary, SupTeamDetail } from '../../types/supervisor'
import type { TaskStatus, TaskPriority } from '../../types/api'
import { HeaderBrand } from '../../components/ui/HeaderBrand'
import { Alert }        from '../../components/ui/Alert'
import { Button }       from '../../components/ui/Button'
import { CustomSelect } from '../../components/ui/controls'
import { FilterSelect } from '../../components/ui/Dropdown'
import { useToastMessage } from '../../components/ui/Toast'
import { useConfirm }   from '../../components/ui/ConfirmDialog'

import { EmptyState } from '../../components/ui/EmptyState'
import { formatDayMonth, todayKey } from '../../lib/format'
import { DateField } from '../../components/ui/DateField'
/* ── Priority badge ── */
const PRIO_CLS: Record<string, string> = {
  low: 'tt-priority low', medium: 'tt-priority medium', high: 'tt-priority high',
}

/* ── Status columns ── */
const STATUS_COLS = [
  { key: 'todo'        as TaskStatus, label: 'قيد الانتظار',  cls: 'todo'        },
  { key: 'in_progress' as TaskStatus, label: 'جارٍ التنفيذ',  cls: 'in_progress' },
  { key: 'done'        as TaskStatus, label: 'مكتملة',         cls: 'done'        },
]

/* ════════════════════════════════════════
   Add / Edit Task Modal
════════════════════════════════════════ */
interface TaskFormProps {
  teamId:  number
  members: { id: number; name: string }[]
  initial?: SupTask
  onClose: () => void
  onSaved: () => void
}

function TaskFormModal({ teamId, members, initial, onClose, onSaved }: TaskFormProps) {
  const [title,       setTitle]       = useState(initial?.title        ?? '')
  const [description, setDescription] = useState(initial?.description  ?? '')
  const [priority,    setPriority]    = useState<TaskPriority>(initial?.priority as TaskPriority ?? 'medium')
  const [dueDate,     setDueDate]     = useState(initial?.due_date      ?? '')
  const [assigneeId,  setAssigneeId]  = useState<string>(
    initial?.assignee ? String(initial.assignee.id) : ''
  )
  const [saving,  setSaving]  = useState(false)
  const [error,   setError]   = useState('')
  const [errors,  setErrors]  = useState<Record<string, string>>({})

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  const handleSubmit = async () => {
    if (!title.trim()) { setErrors({ title: 'عنوان المهمة مطلوب' }); return }
    setSaving(true); setError(''); setErrors({})
    const payload = {
      title:        title.trim(),
      description:  description.trim() || undefined,
      priority:     priority as TaskPriority,
      due_date:     dueDate || undefined,
      assigned_to:  assigneeId ? Number(assigneeId) : undefined,
    }
    try {
      if (initial) {
        await supTasksApi.update(initial.id, {
          ...payload,
          assigned_to: assigneeId ? Number(assigneeId) : null,
        })
      } else {
        await supTasksApi.store(teamId, payload)
      }
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر الحفظ')
    } finally { setSaving(false) }
  }

  const isEdit = !!initial

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>

        <div className="modal-header">
          <div>
            <h2 className="modal-title">{isEdit ? 'تعديل المهمة' : 'إضافة مهمة جديدة'}</h2>
            <p className="modal-sub">{isEdit ? 'عدّل بيانات هذه المهمة' : 'أضف مهمة جديدة لهذا الفريق'}</p>
          </div>
          <button className="modal-close" onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div className="modal-body">
          {error && <Alert variant="error">{error}</Alert>}

          <div className="field">
            <label className="field-label">العنوان <span className="req">*</span></label>
            <input
              className={`control no-icon${errors.title ? ' has-error' : ''}`}
              placeholder="وصف المهمة بإيجاز"
              value={title} onChange={e => setTitle(e.target.value)}
              autoFocus
            />
            {errors.title && <span className="field-error">{errors.title}</span>}
          </div>

          <div className="field">
            <label className="field-label">الوصف</label>
            <textarea className="control no-icon" rows={3}
              placeholder="تفاصيل إضافية..."
              value={description} onChange={e => setDescription(e.target.value)} />
          </div>

          <div className="sup-task-modal-row">
            <CustomSelect
              id="sup-task-priority"
              label="الأولوية"
              value={priority}
              onChange={v => setPriority(v as TaskPriority)}
              options={[
                { value:'low',    label:'🟢 منخفضة' },
                { value:'medium', label:'🟡 متوسطة' },
                { value:'high',   label:'🔴 عالية'  },
              ]}
            />
            <div className="field">
              <DateField label="تاريخ الاستحقاق" value={dueDate} onChange={setDueDate}
                min={todayKey()} placeholder="بدون موعد" />
            </div>
          </div>

          {members.length > 0 && (
            <CustomSelect
              id="sup-task-assignee"
              label="إسناد إلى"
              value={assigneeId}
              onChange={v => setAssigneeId(v)}
              options={[
                { value:'', label:'— غير مسند —' },
                ...members.map(m => ({ value: String(m.id), label: m.name })),
              ]}
            />
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>إلغاء</button>
          <Button loading={saving} onClick={handleSubmit}>
            {isEdit ? 'حفظ التعديلات' : 'إضافة المهمة'}
          </Button>
        </div>

      </div>
    </div>
  )
}

/* ════════════════════════════════════════
   Task Card
════════════════════════════════════════ */
function SupTaskCard({ task, onEdit, onDelete }: {
  task:     SupTask
  onEdit:   (t: SupTask) => void
  onDelete: (t: SupTask) => void
}) {
  const isOverdue = task.is_overdue && task.status !== 'done'

  return (
    <div className={`sup-tt-task${isOverdue ? ' overdue' : ''}`}>

      <div className="sup-tt-task-head">
        <span className={PRIO_CLS[task.priority] ?? 'tt-priority low'}>
          {task.priority_label}
        </span>
        {isOverdue && <span className="tt-overdue-badge">متأخرة</span>}
        {task.created_by && (
          <span className="sup-tt-creator">
            {task.created_by.label}
          </span>
        )}
      </div>

      <div className="sup-tt-task-title">{task.title}</div>
      {task.description && (
        <div className="sup-tt-task-desc">{task.description}</div>
      )}

      <div className="sup-tt-task-meta">
        {task.assignee && (
          <span className="tt-assignee">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
            </svg>
            {task.assignee.name}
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

      {/* Actions — only tasks created by supervisor */}
      {task.can_edit && (
        <div className="sup-tt-task-footer">
          <button className="sup-tt-edit-btn" onClick={() => onEdit(task)} title="تعديل">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
            تعديل
          </button>
          <button className="tt-delete-btn" onClick={() => onDelete(task)} title="حذف">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
              <path d="M10 11v6M14 11v6M9 6V4h6v2"/>
            </svg>
          </button>
        </div>
      )}
    </div>
  )
}

/* ════════════════════════════════════════
   Main Page
════════════════════════════════════════ */
export function SupervisorTeamTasksPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { dialog, confirm } = useConfirm()

  const [team,    setTeam]    = useState<SupTeamDetail | null>(null)
  const [tasks,   setTasks]   = useState<SupTask[]>([])
  const [summary, setSummary] = useState<SupTaskSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')
  const [,     setMsg]     = useToastMessage()
  const [filter,  setFilter]  = useState<'all' | TaskStatus>('all')
  const [showModal, setShowModal] = useState(false)
  const [editing,   setEditing]   = useState<SupTask | null>(null)

  const teamId = Number(id)

  const [assignee, setAssignee] = useState('')
  const [created,  setCreated]  = useState('')
  const narrowed = !!assignee || !!created

  const loadTasks = async (a = assignee, c = created) => {
    try {
      const res = await supTasksApi.index(teamId, { assignee: a, created: c })
      setTasks(res.tasks); setSummary(res.summary)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحميل المهام')
    }
  }

  useEffect(() => {
    void (async () => {
      setLoading(true)
      try {
        const [teamRes] = await Promise.all([
          supTeamsApi.show(teamId),
        ])
        setTeam(teamRes.team)
        await loadTasks()
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'تعذّر التحميل')
      } finally { setLoading(false) }
    })()
  }, [teamId])

  const handleDelete = async (task: SupTask) => {
    const ok = await confirm({
      title:        `حذف مهمة «${task.title}»`,
      message:      'هل أنت متأكد من حذف هذه المهمة؟ لا يمكن التراجع.',
      confirmLabel: 'حذف',
      danger:       true,
    })
    if (!ok) return
    try {
      await supTasksApi.destroy(task.id)
      setMsg('تم حذف المهمة.'); void loadTasks()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر الحذف')
    }
  }

  const members = team?.members.map(m => ({ id: m.id, name: m.name })) ?? []
  const filtered = filter === 'all' ? tasks : tasks.filter(t => t.status === filter)

  return (
    <div className="sl-wrap">
      {dialog}

      {(showModal || editing) && (
        <TaskFormModal
          teamId={teamId}
          members={members}
          initial={editing ?? undefined}
          onClose={() => { setShowModal(false); setEditing(null) }}
          onSaved={() => { setShowModal(false); setEditing(null); void loadTasks() }}
        />
      )}

      {/* Topbar */}
      <header className="sl-topbar">
        <div className="sl-topbar-breadcrumb">
          <Link to="/supervisor/teams">فرقي</Link>
          <span className="sl-topbar-sep">/</span>
          <Link to={`/supervisor/teams/${teamId}`}>{team?.name ?? '—'}</Link>
          <span className="sl-topbar-sep">/</span>
          <span className="sl-topbar-current">مهام الفريق</span>
        </div>
        <HeaderBrand />
      </header>

      <div className="sl-body">
        <div className="sl-body-inner">

          {/* Heading */}
          <div className="sl-page-head">
            <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:12, flexWrap:'wrap' }}>
              <div>
                <button className="idd-back-btn" onClick={() => navigate(`/supervisor/teams/${teamId}`)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 12H5M12 5l-7 7 7 7"/>
                  </svg>
                  العودة لتفاصيل الفريق
                </button>
                <h1 className="sl-page-title" style={{ marginTop:8 }}>
                  مهام {team?.name ?? '—'}
                </h1>
                <p className="sl-page-sub">
                  كل مهام الفريق، ويمكنك تعديل المهام التي أنشأتها أنت وحذفها.
                </p>
              </div>
              <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                إضافة مهمة
              </button>
            </div>
          </div>

          {error && <Alert variant="error">{error}</Alert>}

          {/* Summary */}
          {summary && (
            <div className="sup-task-summary">
              {[
                { label:'المجموع',       val: summary.total,       cls:'' },
                { label:'قيد الانتظار', val: summary.todo,        cls:'todo' },
                { label:'جارٍ التنفيذ', val: summary.in_progress, cls:'in_progress' },
                { label:'مكتملة',        val: summary.done,        cls:'done' },
                { label:'متأخرة',         val: summary.overdue,     cls:'overdue' },
              ].map(s => (
                <div key={s.label} className={`tt-summary-card${s.cls?' '+s.cls:''}`}>
                  <div className="tt-summary-val">{s.val}</div>
                  <div className="tt-summary-label">{s.label}</div>
                </div>
              ))}
              <div className="sup-task-progress-card">
                <div className="sup-task-progress-pct">{summary.progress}%</div>
                <div className="et-progress-track" style={{ flex:1, margin:'0 12px' }}>
                  <div className="et-progress-fill" style={{ width:`${summary.progress}%`, background:'var(--primary)' }}/>
                </div>
                <div className="sup-task-progress-label">الإنجاز</div>
              </div>
            </div>
          )}

          {/* Filter tabs */}
          <div className="tt-toolbar" style={{ marginBottom:16 }}>
            <div className="ideas-tabs">
              {[
                { key:'all'          as const, label:'الكل' },
                { key:'todo'         as TaskStatus, label:'قيد الانتظار' },
                { key:'in_progress'  as TaskStatus, label:'جارٍ التنفيذ' },
                { key:'done'         as TaskStatus, label:'مكتملة' },
              ].map(f => (
                <button key={f.key}
                  className={`idea-tab${filter===f.key?' idea-tab-active':''}`}
                  onClick={() => setFilter(f.key)}>
                  {f.label}
                </button>
              ))}
            </div>
            <div className="filter-row">
              <FilterSelect label="المسؤول" value={assignee} options={[{ value: 'none', label: 'بلا مسؤول' }, ...members.map(m => ({ value: String(m.id), label: m.name }))]}
                onChange={v => { setAssignee(v); void loadTasks(v, created) }} />
              <FilterSelect label="أنشأها" value={created} options={[{ value: 'mine', label: 'أنا' }, { value: 'team', label: 'الفريق' }]}
                onChange={v => { setCreated(v); void loadTasks(assignee, v) }} />
            </div>
          </div>

          {/* Content */}
          {loading ? (
            <div className="tt-columns">
              {STATUS_COLS.map(col => (
                <div key={col.key} className={`tt-col tt-col-${col.cls}`}>
                  <div className="tt-col-title">{col.label}</div>
                  {[1,2].map(i => (
                    <div key={i} className="sup-tt-task">
                      <div className="skel-block" style={{width:'70%',height:13,borderRadius:4,marginBottom:8}}/>
                      <div className="skel-block" style={{width:'90%',height:10,borderRadius:4}}/>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState card art="tasks"
              title={narrowed ? 'لا توجد مهام مطابقة' : filter === 'all' ? 'لا توجد مهام بعد' : 'لا توجد مهام بهذه الحالة'}
              text={narrowed ? 'غيّر المسؤول أو من أنشأ المهمة.' : filter === 'all' ? 'أضف مهمة للفريق، وسيراها القائد والأعضاء في لوحتهم.' : 'جرّب تبويباً آخر.'}
              action={filter === 'all' && !narrowed ? { label: 'إضافة مهمة', onClick: () => setShowModal(true) } : undefined} />
          ) : filter !== 'all' ? (
            /* Flat list when filtered */
            <div className="tt-flat-list">
              {filtered.map(t => (
                <SupTaskCard key={t.id} task={t}
                  onEdit={setEditing} onDelete={handleDelete} />
              ))}
            </div>
          ) : (
            /* Kanban when showing all */
            <div className="tt-columns">
              {STATUS_COLS.map(col => {
                const colTasks = tasks.filter(t => t.status === col.key)
                return (
                  <div key={col.key} className={`tt-col tt-col-${col.cls}`}>
                    <div className="tt-col-title">
                      {col.label}
                      <span className="tt-col-count">{colTasks.length}</span>
                    </div>
                    {colTasks.length === 0 ? (
                      <div className="tt-col-empty">لا توجد مهام</div>
                    ) : (
                      colTasks.map(t => (
                        <SupTaskCard key={t.id} task={t}
                          onEdit={setEditing} onDelete={handleDelete} />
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
