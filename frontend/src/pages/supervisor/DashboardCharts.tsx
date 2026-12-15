import { useEffect, useState, type FocusEvent, type MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import { supTeamsApi } from '../../api/supervisor/teams'
import { supSubmissionsApi } from '../../api/supervisor/submissions'
import { supTasksApi } from '../../api/supervisor/tasks'
import { Panel, Quiet, Tag } from '../../components/dash/Dash'
import { AR, countAr, dayKey, formatDate, formatDayMonth, parseDate, toDate } from '../../lib/format'
import type { SupDashWorkload, SupTeam, SupSubmission, SupTeamDeadline } from '../../types/supervisor'
import { CountUp } from '../../components/ui/CountUp'
import './DashboardCharts.css'

/* ════════════════════════════════════════
   رسوم لوحة المشرف — كلها محسوبة في الواجهة من الـ endpoints الموجودة:
   ‣ جدول الفرق والمراحل ← GET /supervisor/teams + مراحل أول فريق (نفسها لكل الفرق) + التسليمات
   ‣ التسليم في الوقت     ← GET /supervisor/submissions     (is_late لآخر إصدار)
   ‣ نشاط آخر 7 أيام     ← التسليمات + GET /supervisor/teams/{id}/tasks (completed_at)
   الألوان مُتحقَّق منها بأداة dataviz (الوضعين الفاتح والداكن) — انظر DashboardCharts.css
════════════════════════════════════════ */

interface DayActivity { key: string; label: string; short: string; uploads: number; tasks: number }

interface ChartData {
  teams:    SupTeam[]
  stages:   SupTeamDeadline[]
  subs:     SupSubmission[]
  onTime:   number
  late:     number
  days:     DayActivity[]
}

async function loadChartData(): Promise<ChartData> {
  const [teamsRes, subsRes] = await Promise.all([
    supTeamsApi.index(),
    supSubmissionsApi.index({}),
  ])
  const teams = teamsRes.teams.filter(t => t.status !== 'rejected')
  const subs: SupSubmission[] = subsRes.submissions

  // آخر 7 أيام (اليوم آخرها)
  const days: DayActivity[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i)
    days.push({
      key: dayKey(d), uploads: 0, tasks: 0,
      label: formatDate(d, { weekday: 'long', day: 'numeric', month: 'long' }),
      short: i === 0 ? 'اليوم' : formatDate(d, { weekday: 'short' }),
    })
  }
  const byKey = new Map(days.map(d => [d.key, d]))

  for (const s of subs) {
    const day = byKey.get(dayKey(toDate(s.submitted_at)))
    if (day) day.uploads++
  }

  // المهام المنجزة: طلب لكل فريق (عدد فرق المشرف صغير، حد أقصى 6)
  const [stages, taskLists] = await Promise.all([
    teams[0] ? supTeamsApi.show(teams[0].id).then(r => r.team.deadlines) : [],
    Promise.all(teams.map(t => supTasksApi.index(t.id).then(r => r.tasks).catch(() => []))),
  ])
  for (const list of taskLists) for (const t of list) {
    if (!t.completed_at) continue
    const day = byKey.get(dayKey(toDate(t.completed_at)))
    if (day) day.tasks++
  }

  return {
    teams, stages, subs,
    onTime: subs.filter(s => !s.is_late).length,
    late:   subs.filter(s => s.is_late).length,
    days,
  }
}

/* ── Tooltip مشترك: يتبع العنصر تحت المؤشر أو عليه التركيز ── */
interface Tip { x: number; y: number; title: string; lines: string[] }

function useTooltip() {
  const [tip, setTip] = useState<Tip | null>(null)
  const show = (title: string, lines: string[]) => (e: MouseEvent<HTMLElement> | FocusEvent<HTMLElement>) => {
    const host = (e.currentTarget.closest('.dc-card') as HTMLElement).getBoundingClientRect()
    const r = e.currentTarget.getBoundingClientRect()
    setTip({ x: r.left + r.width / 2 - host.left, y: r.top - host.top, title, lines })
  }
  const hide = () => setTip(null)
  const node = tip && (
    <div className="dc-tip" style={{ left: tip.x, top: tip.y }} role="tooltip">
      <div className="dc-tip-title">{tip.title}</div>
      {tip.lines.map(l => <div key={l} className="dc-tip-line">{l}</div>)}
    </div>
  )
  return { show, hide, node }
}

/* ════════ 1) الفرق × المراحل ════════ */
function StageCell({ stage, sub }: { stage: SupTeamDeadline; sub?: SupSubmission }) {
  if (sub?.status === 'graded')   return <Tag tone="good">{sub.grade} من {stage.max_score}</Tag>
  if (sub?.status === 'returned') return <Tag tone="info">معاد للتعديل</Tag>
  if (sub)                        return <Tag tone="warn">{sub.is_late ? 'متأخر، بلا تقييم' : 'بلا تقييم'}</Tag>
  if (parseDate(stage.due_at) < new Date()) return <Tag tone="bad">لم يسلّم</Tag>
  return <span className="later">لم يحن</span>
}

function TeamsMatrix({ teams, stages, subs, capacity }: Pick<ChartData, 'teams' | 'stages' | 'subs'> & { capacity: string }) {
  const now = stages.find(s => parseDate(s.due_at) >= new Date())?.id
  return (
    <Panel title="فرقي ومراحل التسليم" sub={capacity} link={{ to: '/supervisor/teams', label: 'كل الفرق' }}>
      {teams.length === 0 ? <Quiet icon="users" title="لا توجد فرق بعد">تظهر هنا الفرق التي تتشكّل على أفكارك.</Quiet> : (
        <div className="dx-matrix-wrap">
          <table className="dx-matrix">
            <thead>
              <tr>
                <th scope="col">الفريق</th><th scope="col">المهام</th>
                {stages.map(s => <th key={s.id} scope="col" className={s.id === now ? 'now' : undefined}>{s.title}<small>{formatDayMonth(s.due_at)}</small></th>)}
              </tr>
            </thead>
            <tbody>
              {teams.map(t => (
                <tr key={t.id}>
                  <th scope="row"><Link to={`/supervisor/teams/${t.id}`}>{t.name}</Link><small>{t.status_label}</small></th>
                  <td className="prog"><span>{t.progress}%</span><span className="dx-bar" aria-hidden="true"><span style={{ width: `${t.progress}%` }} /></span></td>
                  {stages.map(s => <td key={s.id}><StageCell stage={s} sub={subs.find(x => x.team.id === t.id && x.deadline.id === s.id)} /></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  )
}

/* ════════ 2) التسليم في الوقت ════════ */
function OnTimeChart({ onTime, late }: { onTime: number; late: number }) {
  const { show, hide, node } = useTooltip()
  const total = onTime + late
  const pct = total === 0 ? 0 : Math.round(onTime * 100 / total)

  return (
    <div className="dx-panel dc-card">
      <div className="dc-head">
        <div className="dc-title">التسليم في الوقت</div>
        <div className="dc-sub">آخر إصدار لكل فريق في كل مرحلة</div>
      </div>
      {total === 0 ? (
        <Quiet icon="file" title="لا توجد تسليمات بعد" />
      ) : (
        <div className="dc-ontime">
          <div className="dc-hero">
            <span className="dc-hero-val"><CountUp value={pct} />%</span>
            <span className="dc-hero-label">من التسليمات في وقتها</span>
          </div>
          <div className="dc-seg" aria-hidden>
            {onTime > 0 && (
              <span className="dc-seg-part dc-c-ontime" style={{ flexGrow: onTime }} tabIndex={0}
                onMouseEnter={show('في الوقت', [`${onTime} من ${total} تسليم`])} onMouseLeave={hide}
                onFocus={show('في الوقت', [`${onTime} من ${total} تسليم`])} onBlur={hide} />
            )}
            {late > 0 && (
              <span className="dc-seg-part dc-c-late" style={{ flexGrow: late }} tabIndex={0}
                onMouseEnter={show('متأخر', [`${late} من ${total} تسليم`])} onMouseLeave={hide}
                onFocus={show('متأخر', [`${late} من ${total} تسليم`])} onBlur={hide} />
            )}
          </div>
          <ul className="dc-legend">
            <li><span className="dc-swatch dc-c-ontime" />في الوقت <strong>{onTime}</strong></li>
            <li><span className="dc-swatch dc-c-late" />متأخر <strong>{late}</strong></li>
          </ul>
          <table className="sr-only">
            <caption>التسليم في الوقت</caption>
            <tbody><tr><th>في الوقت</th><td>{onTime}</td></tr><tr><th>متأخر</th><td>{late}</td></tr></tbody>
          </table>
        </div>
      )}
      {node}
    </div>
  )
}

/* ════════ 3) نشاط آخر 7 أيام ════════ */
function WeeklyActivityChart({ days }: { days: DayActivity[] }) {
  const { show, hide, node } = useTooltip()
  const totals = days.map(d => d.uploads + d.tasks)
  const max = Math.max(...totals)
  const scale = Math.max(max, 4)          // سقف أدنى حتى لا تبدو قيمة 1 كعمود ممتلئ
  const sum = totals.reduce((a, b) => a + b, 0)

  return (
    <div className="dx-panel dc-card">
      <div className="dc-head">
        <div className="dc-title">نشاط الأسبوع</div>
        <div className="dc-sub">ملفات مرفوعة ومهام منجزة في آخر 7 أيام · المجموع {sum}</div>
      </div>
      {sum === 0 ? (
        <Quiet icon="calendar" title="لا يوجد نشاط هذا الأسبوع" />
      ) : (
        <>
          <div className="dc-cols" aria-hidden>
            {days.map((d, i) => {
              const total = totals[i]
              const lines = [`${d.uploads} ملف مرفوع`, `${d.tasks} مهمة منجزة`]
              return (
                <div key={d.key} className="dc-col" tabIndex={0}
                  onMouseEnter={show(d.label, lines)} onMouseLeave={hide} onFocus={show(d.label, lines)} onBlur={hide}>
                  <div className="dc-col-plot">
                    {total > 0 && <span className="dc-col-val">{total}</span>}
                    {total > 0 && <span className="dc-col-bar" style={{ height: `${(total / scale) * 100}%` }} />}
                  </div>
                  <span className="dc-col-label">{d.short}</span>
                </div>
              )
            })}
          </div>
          <table className="sr-only">
            <caption>نشاط آخر 7 أيام</caption>
            <thead><tr><th>اليوم</th><th>ملفات مرفوعة</th><th>مهام منجزة</th></tr></thead>
            <tbody>{days.map(d => <tr key={d.key}><td>{d.label}</td><td>{d.uploads}</td><td>{d.tasks}</td></tr>)}</tbody>
          </table>
        </>
      )}
      {node}
    </div>
  )
}

/* ════════ الحاوية ════════ */
export function DashboardOverview({ workload: w }: { workload: SupDashWorkload }) {
  const [data,  setData]  = useState<ChartData | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    loadChartData()
      .then(d => { if (active) setData(d) })
      .catch(() => { if (active) setError(true) })
    return () => { active = false }
  }, [])

  if (error) return null   // الرسوم إضافة؛ فشلها لا يعطّل باقي اللوحة

  if (!data) return (
    <div className="dx-cols even">
      {[1, 2].map(i => (
        <div key={i} className="dx-panel dc-card">
          <div className="skel-block" style={{ width: '45%', height: 14, borderRadius: 5, marginBottom: 18 }} />
          <div className="skel-block" style={{ width: '100%', height: 120, borderRadius: 8 }} />
        </div>
      ))}
    </div>
  )

  return (
    <>
      <TeamsMatrix {...data} capacity={`تشرف على ${w.current_teams} من أصل ${w.max_teams}${w.free_slots > 0 ? `، وبقي ${countAr(w.free_slots, AR.seat)}` : '، واكتمل العدد'}`} />
      <div className="dx-cols even">
        <OnTimeChart onTime={data.onTime} late={data.late} />
        <WeeklyActivityChart days={data.days} />
      </div>
    </>
  )
}
