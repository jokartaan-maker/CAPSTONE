import { useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { adminApi } from '../../api/admin'
import { ApiError } from '../../api/client'
import type { AdStatistics } from '../../types/admin'
import { useLoad } from '../../hooks/useLoad'
import { formatDateTime } from '../../lib/format'
import { StaffPage, LoadState, StatCards, InfoList, Badge } from '../../components/layout/StaffPage'
import { Button } from '../../components/ui/Button'
import { Dropdown } from '../../components/ui/Dropdown'
import { EmptyState } from '../../components/ui/EmptyState'
import { toast } from '../../components/ui/Toast'
import { PrintButton, PrintHeader } from '../../components/ui/Print'
import './StatisticsPage.css'

type Mark = 'good' | 'warn' | 'bad' | 'main' | 'none'
interface Part { label: string; value: number; mark: Mark }

/** كل واحد من مجموعة مقسّماً حسب الحالة، والأرقام مكتوبة في المفتاح */
function Segments({ parts, legend = true }: { parts: Part[]; legend?: boolean }) {
  const shown = parts.filter(p => p.value > 0)
  return (
    <>
      <div className={`as-seg${shown.length ? ' has-data' : ''}`} role="img" aria-label={parts.map(p => `${p.label}: ${p.value}`).join('، ')}>
        {shown.map(p => <span key={p.label} className={`as-${p.mark}`} style={{ flex: p.value }} title={`${p.label}: ${p.value}`} />)}
      </div>
      {legend && (
        <ul className="as-legend">
          {parts.map(p => <li key={p.label}><span className={`as-dot as-${p.mark}`} />{p.label} <strong>{p.value}</strong></li>)}
        </ul>
      )}
    </>
  )
}

function Card({ title, sub, link, wide, children }: {
  title: string; sub?: string; link?: { to: string; label: string }; wide?: boolean; children: ReactNode
}) {
  return (
    <section className={`sl-card${wide ? ' as-wide' : ''}`}>
      <div className="sl-card-header">
        <div>
          <div className="sl-card-title">{title}</div>
          {sub && <div className="sl-card-sub">{sub}</div>}
        </div>
        {link && <Link to={link.to} className="sl-card-link">{link.label}</Link>}
      </div>
      {wide ? children : <div className="sl-card-body">{children}</div>}
    </section>
  )
}

function Results({ r }: { r: AdStatistics['results'] }) {
  if (!r.students_graded) {
    return <EmptyState compact art="done" title="لا توجد علامات معتمدة بعد" text="تظهر النتائج بعد أن تعتمد اللجنة علامات الفرق." />
  }
  const max = Math.max(...r.distribution.map(d => d.students), 1)
  const score = (v: number | string | null) => v === null ? null : Number(v)
  return (
    <div className="as-results">
      <InfoList rows={[
        { label: 'نسبة النجاح',  value: `${r.pass_rate}% (${r.passed} من ${r.students_graded})` },
        { label: 'علامة النجاح', value: r.pass_mark },
        { label: 'المتوسط',      value: score(r.average) },
        { label: 'أعلى علامة',   value: score(r.highest) },
        { label: 'أدنى علامة',   value: score(r.lowest) },
      ]} />
      <div>
        <h3 className="st-section-title">عدد الطلاب حسب العلامة</h3>
        <div className="as-bars">
          {r.distribution.map(d => [
            <bdi key={d.range} className="as-bar-label">{d.range}</bdi>,
            <div key={`${d.range}-bar`} className="as-bar-track">
              {d.students > 0 && <span className="as-bar" style={{ width: `${d.students / max * 85}%` }} />}
              <strong>{d.students}</strong>
            </div>,
          ])}
        </div>
      </div>
    </div>
  )
}

function Content({ s }: { s: AdStatistics }) {
  const { people, majors, ideas, teams, load, submissions, tasks, results } = s
  return (
    <>
      <StatCards items={[
        { label: 'الطلاب',   value: people.students.total,       sub: `${people.students.with_team} ضمن فريق، ${people.students.without_team} بدون فريق`, tone: 'blue', to: '/admin/students' },
        { label: 'المشرفون', value: people.supervisors.approved, sub: `${people.supervisors.pending} بانتظار القبول`, tone: 'purple', to: '/admin/supervisors' },
        { label: 'الفرق',    value: teams.total,                 sub: `${teams.members_total} عضو، بمعدل ${teams.average_members} لكل فريق`, tone: 'teal' },
        { label: 'الأفكار',  value: ideas.total,                 sub: `${ideas.approved_available} متاحة لفرق جديدة`, tone: 'amber' },
      ]} />

      <div className="as-grid">
        <Card title="الأفكار" sub="حسب قرار اللجنة">
          <Segments parts={[
            { label: 'معتمدة',       value: ideas.approved, mark: 'good' },
            { label: 'قيد المراجعة', value: ideas.pending,  mark: 'warn' },
            { label: 'مرفوضة',       value: ideas.rejected, mark: 'bad' },
          ]} />
          <InfoList rows={[
            { label: 'معتمدة وعليها فريق',  value: ideas.approved_taken },
            { label: 'معتمدة ومتاحة',       value: ideas.approved_available },
            { label: 'اقترحها طلاب',        value: ideas.proposed_by_students },
            { label: 'من بنك الأفكار',      value: ideas.from_bank },
          ]} />
        </Card>

        <Card title="الفرق" sub="حسب قرار المشرف">
          <Segments parts={[
            { label: 'معتمدة',       value: teams.active,   mark: 'good' },
            { label: 'قيد المراجعة', value: teams.forming,  mark: 'warn' },
            { label: 'مرفوضة',       value: teams.rejected, mark: 'bad' },
          ]} />
          <InfoList rows={[
            { label: 'فرق مكتملة العدد',       value: teams.full_teams },
            { label: 'مجموع الأعضاء',          value: teams.members_total },
            { label: 'أعضاء لم يسجّلوا بعد',   value: teams.external_members },
          ]} />
        </Card>

        <Card title="مهام الفرق" sub={tasks.total ? `أُنجز ${tasks.done_percent}% من ${tasks.total} مهمة` : 'لا توجد مهام في هذا الفصل'}>
          <Segments parts={[
            { label: 'منجزة',       value: tasks.done,        mark: 'good' },
            { label: 'قيد التنفيذ', value: tasks.in_progress, mark: 'main' },
            { label: 'لم تبدأ',     value: tasks.todo,        mark: 'none' },
          ]} />
          <InfoList rows={[{ label: 'متأخرة عن موعدها', value: tasks.overdue }]} />
        </Card>
      </div>

      <Card wide title="النتائج النهائية" sub={`${results.teams_finalized} فريق اعتُمدت علاماته، و${results.teams_pending} بانتظار الاعتماد`}>
        <Results r={results} />
      </Card>

      <Card wide title="مراحل التسليم" sub={`آخر إصدار لكل فريق، من أصل ${submissions.teams_total} فريق`}>
        {submissions.deadlines.length === 0
          ? <EmptyState compact art="calendar" title="لا توجد مراحل تسليم" text="تضيفها اللجنة من بوابتها." />
          : (
            <div className="st-table-wrap">
              <table className="st-table">
                <thead><tr><th>المرحلة</th><th>سلّم</th><th>لم يسلّم</th><th>بانتظار المراجعة</th><th>مقيّم</th><th>معاد للتعديل</th><th>متأخر</th><th>متوسط العلامة</th></tr></thead>
                <tbody>
                  {submissions.deadlines.map(d => (
                    <tr key={d.id}>
                      <td>
                        <div className="st-cell-main">{d.title}</div>
                        <div className="st-cell-sub">{formatDateTime(d.due_at)}{d.is_past && ' · انتهى الموعد'}</div>
                      </td>
                      <td className="as-num">{d.submitted}</td>
                      <td className="as-num">{d.not_submitted}</td>
                      <td className="as-num">{d.pending}</td>
                      <td className="as-num">{d.graded}</td>
                      <td className="as-num">{d.returned}</td>
                      <td className="as-num">{d.late}</td>
                      <td className="as-num">{d.average_grade === null ? '—' : `${d.average_grade} من ${d.max_score}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </Card>

      <Card wide title="حمل المشرفين" sub={`${load.total_teams} فريق من أصل ${load.total_capacity} مكان، و${load.full_count} مشرف اكتمل عدده`}
        link={{ to: '/admin/supervisors?status=approved', label: 'إدارة المشرفين' }}>
        {load.supervisors.length === 0
          ? <EmptyState compact art="team" title="لا يوجد مشرفون مقبولون" text="يظهر هنا كل مشرف بعد قبول تسجيله." />
          : (
            <div className="st-table-wrap">
              <table className="st-table">
                <thead><tr><th>المشرف</th><th>الفرق</th><th>نسبة الحمل</th><th>الحالة</th></tr></thead>
                <tbody>
                  {load.supervisors.map(p => (
                    <tr key={p.id}>
                      <td><Link to={`/admin/supervisors?status=approved&id=${p.id}`} className="st-cell-main">{p.name}</Link></td>
                      <td className="as-num">{p.teams} من {p.max_teams}</td>
                      <td>
                        <div className="as-load">
                          <div className="st-bar"><span style={{ width: `${Math.min(p.percent, 100)}%` }} /></div>
                          <span className="as-num">{p.percent}%</span>
                        </div>
                      </td>
                      <td>{!p.is_active ? <Badge tone="muted">حساب معطّل</Badge> : p.is_full ? <Badge tone="warning">مكتمل</Badge> : <Badge tone="success">متاح</Badge>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </Card>

      <Card wide title="الطلاب حسب القسم">
        <div className="st-table-wrap">
          <table className="st-table">
            <thead><tr><th>القسم</th><th>الطلاب</th><th>ضمن فريق</th><th>بدون فريق</th></tr></thead>
            <tbody>
              {majors.majors.map(m => (
                <tr key={m.major}>
                  <td className="st-cell-main">{m.major}</td>
                  <td className="as-num">{m.students}</td>
                  <td className="as-num">{m.with_team}</td>
                  <td className="as-num">{m.students - m.with_team}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}

export function AdminStatisticsPage() {
  const [params, setParams] = useSearchParams()
  const wanted = Number(params.get('term')) || null
  const [exporting, setExporting] = useState(false)

  const state = useLoad(async () => {
    const { terms } = await adminApi.terms()
    const term = terms.find(t => t.id === wanted) ?? terms.find(t => t.is_current) ?? null
    return { terms, term, stats: term && await adminApi.statistics(term.id) }
  }, [wanted])

  const { terms = [], term = null, stats = null } = state.data ?? {}
  const selected = terms.some(t => t.id === wanted) ? wanted : terms.find(t => t.is_current)?.id

  const exportGrades = async () => {
    if (!term) return
    setExporting(true)
    try { await adminApi.exportFinalGrades(term) }
    catch (e) { toast.error(e instanceof ApiError ? e.message : 'تعذّر تنزيل الملف') }
    finally { setExporting(false) }
  }

  return (
    <StaffPage crumbs={[{ label: 'الإحصائيات' }]} title="الإحصائيات" sub="أرقام الفصل الدراسي ونتائجه"
      actions={terms.length > 0 && <>
        <Dropdown className="st-filter" label="الفصل الدراسي" placeholder="اختر الفصل" value={String(selected ?? '')}
          onChange={id => setParams({ term: id }, { replace: true })}
          options={terms.map(t => ({ value: t.id, label: t.is_current ? `${t.name} (الحالي)` : t.name }))} />
        <Button type="button" variant="secondary" loading={exporting} onClick={() => void exportGrades()}
          disabled={state.loading || !stats?.results.students_graded}
          title={stats && !stats.results.students_graded ? 'لا توجد علامات معتمدة في هذا الفصل' : undefined}>
          تنزيل العلامات (CSV)
        </Button>
        {stats && <PrintButton />}
      </>}>
      <LoadState {...state} onRetry={state.reload} rows={6}>
        {({ stats }) => stats
          ? <><PrintHeader title="إحصائيات مشاريع التخرج" rows={[{ label: 'الفصل', value: term?.name }]} /><Content s={stats} /></>
          : <EmptyState card art="calendar" title="لا يوجد فصل حالي" text="اختر فصلاً من القائمة، أو فعّل فصلاً من صفحة الفصول."
              action={{ label: 'إدارة الفصول', to: '/admin/terms' }} />}
      </LoadState>
    </StaffPage>
  )
}
