import type { ReactNode } from 'react'
import { formatDate } from '../../lib/format'
import { Button } from './Button'
import { CapstoneLogotype } from './CapstoneLogotype'
import './Print.css'

/** يفتح نافذة الطباعة، ومنها «حفظ كملف PDF» */
export function PrintButton() {
  return (
    <Button type="button" variant="secondary" onClick={() => window.print()}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><path d="M6 14h12v7H6z" />
      </svg>
      طباعة أو PDF
    </Button>
  )
}

/** ترويسة الورقة: تظهر في الطباعة فقط */
export function PrintHeader({ title, rows }: { title: string; rows: { label: string; value: ReactNode }[] }) {
  return (
    <div className="print-head" aria-hidden="true">
      <div className="print-head-top">
        <CapstoneLogotype height={44} />
        <span>تاريخ الطباعة: {formatDate(new Date())}</span>
      </div>
      <h1>{title}</h1>
      <dl>{rows.map(r => <div key={r.label}><dt>{r.label}</dt><dd>{r.value ?? '—'}</dd></div>)}</dl>
    </div>
  )
}
