import { useEffect, useRef, useState } from 'react'
import { finalGradeApi } from '../../api/finalGrade'
import type { FinalGrade } from '../../types/api'
import { useLoad } from '../../hooks/useLoad'
import { formatDateTime } from '../../lib/format'
import { StaffPage, LoadState, Badge } from '../../components/layout/StaffPage'
import { EmptyState } from '../../components/ui/EmptyState'
import { CountUp } from '../../components/ui/CountUp'
import { PrintButton, PrintHeader } from '../../components/ui/Print'
import { confetti } from '../../lib/confetti'
import { useAuth } from '../../context/AuthContext'
import './FinalGradePage.css'

/** رقم بمنزلتين كحد أقصى وبدون أصفار زائدة */
const num = (n: number) => String(Math.round(Number(n) * 100) / 100)

function Bar({ value, max }: { value: number; max: number }) {
  return <div className="st-bar"><span style={{ width: `${max > 0 ? Math.min(100, (Number(value) / max) * 100) : 0}%` }} /></div>
}

function Part({ label, score, weight }: { label: string; score: number; weight: number }) {
  return (
    <div className="fg-row">
      <div className="fg-row-head">
        <span>{label} <small>({weight}% من النهائية)</small></span>
        <strong>{num(score)} من 100</strong>
      </div>
      <Bar value={score} max={100} />
      <div className="st-cell-sub">أضافت {num(Number(score) * weight / 100)} إلى علامتك النهائية</div>
    </div>
  )
}

const SEEN = 'capstone_grade_seen'

/** العلامة داخل دائرة تمتلئ. أول مرة يراها الناجح: حركة أطول وقصاصات ملوّنة. */
function GradeRing({ grade: g }: { grade: FinalGrade }) {
  const ref = useRef<HTMLDivElement>(null)
  const { student } = useAuth()
  const mark = `${student?.id}:${g.finalized_at}`
  const [first] = useState(() => g.passed && localStorage.getItem(SEEN) !== mark)
  const ms = first ? 1400 : 500
  const score = Number(g.final_score)

  useEffect(() => {
    if (!first) return
    let stop = () => {}
    const timer = setTimeout(() => {
      localStorage.setItem(SEEN, mark)
      if (ref.current) stop = confetti(ref.current)
    }, ms)
    return () => { clearTimeout(timer); stop() }
  }, [])

  return (
    <div ref={ref} className={`fg-ring ${g.passed ? 'ok' : 'no'}`}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="54" className="track" />
        {score > 0 && <circle cx="60" cy="60" r="54" className="fill" pathLength={100} transform="rotate(-90 60 60)"
          strokeDasharray={`${Math.min(score, 100)} 100`} style={{ animationDuration: `${ms}ms` }} />}
      </svg>
      <div className="fg-total-value"><CountUp value={score} duration={ms} decimals={2} /></div>
    </div>
  )
}

function Grade({ grade: g }: { grade: FinalGrade }) {
  return (
    <div className="st-grid-2">
      <div className="st-stack">
        <section className="sl-card">
          <div className="sl-card-header"><div className="sl-card-title">كيف حُسبت العلامة</div></div>
          <div className="sl-card-body">
            <Part label="علامة المشرف" score={g.supervisor_score} weight={g.supervisor_weight} />
            <Part label="علامة اللجنة" score={g.committee_score} weight={g.committee_weight} />
          </div>
        </section>

        <section className="sl-card">
          <div className="sl-card-header">
            <div>
              <div className="sl-card-title">تقييم العرض النهائي</div>
              <div className="sl-card-sub">متوسط تقييمات أعضاء اللجنة</div>
            </div>
          </div>
          <div className="sl-card-body">
            {g.criteria.map(c => (
              <div key={c.key} className="fg-row">
                <div className="fg-row-head"><span>{c.label}</span><strong>{num(c.average)} من {c.max}</strong></div>
                <Bar value={c.average} max={c.max} />
              </div>
            ))}
          </div>
        </section>

        {g.committee_feedback.length > 0 && (
          <section className="sl-card">
            <div className="sl-card-header"><div className="sl-card-title">ملاحظات اللجنة</div></div>
            <div className="sl-card-body st-stack">
              {g.committee_feedback.map((f, i) => <div key={i} className="st-note fg-feedback">{f}</div>)}
            </div>
          </section>
        )}
      </div>

      <section className="sl-card">
        <div className="sl-card-body fg-total">
          <div className="fg-total-label">علامتك النهائية</div>
          <GradeRing grade={g} />
          <div className="st-cell-sub">من 100 · النجاح من {g.pass_mark}</div>
          <Badge tone={g.passed ? 'success' : 'danger'}>{g.result_label}</Badge>
          {g.finalized_at && <div className="fg-total-date">اعتُمدت {formatDateTime(g.finalized_at)}</div>}
        </div>
      </section>
    </div>
  )
}

export function FinalGradePage() {
  // نلفّ النتيجة بكائن لأن null هنا تعني «بلا فريق» وليس «لم تُحمَّل بعد»
  const state = useLoad(async () => ({ res: await finalGradeApi.show() }), [])
  const { student } = useAuth()

  return (
    <StaffPage crumbs={[{ label: 'نظرة عامة', to: '/student/dashboard' }, { label: 'علامتي النهائية' }]}
      title="علامتي النهائية" sub="نتيجة مشروع التخرج في الفصل الحالي."
      actions={state.data?.res?.is_published && <PrintButton />}>
      <LoadState {...state} onRetry={state.reload}>
        {({ res }) => {
          if (!res) return (
            <EmptyState card art="team" title="لست في فريق هذا الفصل" text="تظهر علامتك هنا بعد انضمامك إلى فريق وتقييم مشروعه."
              action={{ label: 'استكشاف الفرق', to: '/student/teams/explore' }} />
          )
          if (!res.is_published) return (
            <EmptyState card art="files" title="لم تُعتمد العلامات بعد" text="تظهر علامتك هنا بعد تقييم العرض النهائي واعتماد رئيس اللجنة."
              action={{ label: 'التقارير والملفات', to: '/student/reports' }} />
          )
          return <>
            <PrintHeader title="العلامة النهائية لمشروع التخرج" rows={[
              { label: 'الطالب',        value: student?.name },
              { label: 'الرقم الجامعي', value: student?.university_number },
              { label: 'القسم',         value: student?.major },
              { label: 'البريد',        value: student?.email },
            ]} />
            <Grade grade={res.final_grade} />
          </>
        }}
      </LoadState>
    </StaffPage>
  )
}
