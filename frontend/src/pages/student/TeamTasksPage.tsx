import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './TeamTasksPage.css'
import { tasksApi } from '../../api/tasks'
import { ApiError } from '../../api/client'
import type { Task, TaskSummary, TaskStatus, TaskPriority, StoreTaskPayload } from '../../types/api'
import { CapstoneLogotype } from '../../components/ui/CapstoneLogotype'
import { usePageLoader } from '../../hooks/usePageLoader'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { CustomSelect } from '../../components/ui/controls'
import { useConfirm } from '../../components/ui/ConfirmDialog'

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

function TaskCard({ task, onStatusChange, onDelete }: {
  task: Task
  onStatusChange: (id: number, status: TaskStatus) => void
  onDelete: (id: number) => void
}) {
  const p = PRIORITY_MAP[task.priority]
  const isOverdue = task.is_overdue && task.status !== 'done'

  return (
    <div className={`tt-task${isOverdue ? ' overdue' : ''}`}>
      <div className="tt-task-head">
        <span className={`tt-priority ${p.cls}`}>{p.label}</span>
        {isOverdue && <span className="tt-overdue-badge">متأخرة</span>}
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
            {new Date(task.due_date).toLocaleDateString('ar-SY', { month:'short', day:'numeric' })}
          </span>
        )}
      </div>
      <div className="tt-task-footer">
        <CustomSelect
          id={`task-status-${task.id}`}
          label=""
          value={task.status}
          onChange={v => onStatusChange(task.id, v as TaskStatus)}
          options={[
            { value: 'todo',        label: 'قيد الانتظار' },
            { value: 'in_progress', label: 'جارٍ التنفيذ' },
            { value: 'done',        label: 'مكتملة' },
          ]}
          className="tt-status-custom"
        />
        <button className="tt-delete-btn" onClick={() => onDelete(task.id)} title="حذف">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
            <path d="M10 11v6M14 11v6M9 6V4h6v2"/>
          </svg>
        </button>
      </div>
    </div>
  )
}

function AddTaskModal({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [title,       setTitle]       = useState('')
  const [description, setDescription] = useState('')
  const [priority,    setPriority]    = useState<TaskPriority>('medium')
  const [dueDate,     setDueDate]     = useState('')
  const [submitting,  setSubmitting]  = useState(false)
  const [error,       setError]       = useState('')
  const [err,         setErr]         = useState<Record<string,string>>({})

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  const handleSubmit = async () => {
    if (!title.trim()) { setErr({ title: 'عنوان المهمة مطلوب' }); return }
    setSubmitting(true); setError('')
    const payload: StoreTaskPayload = {
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      due_date: dueDate || undefined,
    }
    try {
      await tasksApi.store(payload)
      onAdded()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'تعذّر إضافة المهمة')
    } finally { setSubmitting(false) }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">إضافة مهمة جديدة</h2>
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
            <input className={`control no-icon${err.title?' has-error':''}`}
              placeholder="وصف المهمة بإيجاز"
              value={title} onChange={e => setTitle(e.target.value)} />
            {err.title && <span className="field-error">{err.title}</span>}
          </div>
          <div className="field">
            <label className="field-label">وصف (اختياري)</label>
            <textarea className="control no-icon" rows={3}
              placeholder="تفاصيل إضافية..."
              value={description} onChange={e => setDescription(e.target.value)} />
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
              <label className="field-label">تاريخ الاستحقاق</label>
              <input
                type="date"
                className="control no-icon"
                value={dueDate}
                min={new Date().toISOString().split('T')[0]}
                onChange={e => setDueDate(e.target.value)}
              />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>إلغاء</button>
          <Button loading={submitting} onClick={handleSubmit}>إضافة المهمة</Button>
        </div>
      </div>
    </div>
  )
}

export function TeamTasksPage() {
  const pageLoading = usePageLoader(350)
  const { dialog, confirm } = useConfirm()
  const [tasks,    setTasks]   = useState<Task[]>([])
  const [summary,  setSummary] = useState<TaskSummary | null>(null)
  const [loading,  setLoading] = useState(true)
  const [error,    setError]   = useState('')
  const [showAdd,  setShowAdd] = useState(false)
  const [filter,   setFilter]  = useState<'all' | TaskStatus>('all')

  const load = async () => {
    setLoading(true); setError('')
    try {
      const res = await tasksApi.index()
      setTasks(res.tasks)
      setSummary(res.summary)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر تحميل المهام')
    } finally { setLoading(false) }
  }

  useEffect(() => { void load() }, [])

  const handleStatusChange = async (id: number, status: TaskStatus) => {
    try {
      const res = await tasksApi.updateStatus(id, { status })
      setTasks(prev => prev.map(t => t.id === id ? res.task : t))
      if (res.summary) setSummary(res.summary)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر التحديث')
    }
  }

  const handleDelete = async (id: number) => {
    const ok = await confirm({
      title:        'حذف المهمة',
      message:      'هل أنت متأكد من حذف هذه المهمة؟ لا يمكن التراجع.',
      confirmLabel: 'حذف',
      danger:       true,
    })
    if (!ok) return
    try {
      await tasksApi.destroy(id)
      setTasks(prev => prev.filter(t => t.id !== id))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'تعذّر الحذف')
    }
  }

  const isLoading = loading || pageLoading
  const filtered  = filter === 'all' ? tasks : tasks.filter(t => t.status === filter)

  return (
    <div className="db-wrap">
      {dialog}
      {showAdd && <AddTaskModal onClose={() => setShowAdd(false)} onAdded={() => { setShowAdd(false); void load() }} />}

      <header className="db-topbar">
        <div className="db-topbar-breadcrumb">
          <Link to="/student/dashboard">مساحة الطالب</Link>
          <span className="db-topbar-sep">/</span>
          <span className="db-topbar-current">مهام الفريق</span>
        </div>
        <CapstoneLogotype height={36} />
      </header>

      <div className="db-body">
        <div className="db-body-inner">

          <div className="db-page-head">
            <h1 className="db-page-title">مهام الفريق</h1>
            <p className="db-page-sub">تتبع مهام فريقك وتحديث حالتها.</p>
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
                  <div className="tt-summary-val">{s.val}</div>
                  <div className="tt-summary-label">{s.label}</div>
                </div>
              ))}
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
            <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
              إضافة مهمة
            </button>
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
            <div className="db-card">
              <div className="db-empty" style={{padding:'40px 16px'}}>
                <div className="db-empty-emoji">📋</div>
                <div className="db-empty-text">لا توجد مهام</div>
              </div>
            </div>
          ) : filter !== 'all' ? (
            <div className="tt-flat-list">
              {filtered.map(t => (
                <TaskCard key={t.id} task={t} onStatusChange={handleStatusChange} onDelete={handleDelete} />
              ))}
            </div>
          ) : (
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
                        <TaskCard key={t.id} task={t} onStatusChange={handleStatusChange} onDelete={handleDelete} />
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
