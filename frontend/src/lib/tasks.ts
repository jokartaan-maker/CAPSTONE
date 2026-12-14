interface Counted { total: number; todo: number; in_progress: number; done: number; overdue: number; progress?: number }

/** ملخّص المهام بعد استبعاد ما حُذف وينتظر «تراجع» */
export function withoutTasks<S extends Counted>(s: S, gone: { status: 'todo' | 'in_progress' | 'done'; is_overdue: boolean }[]): S {
  if (!gone.length) return s
  const n: S = { ...s, total: s.total - gone.length }
  for (const t of gone) { n[t.status]--; if (t.is_overdue) n.overdue-- }
  if (s.progress !== undefined) n.progress = n.total ? Math.round((n.done / n.total) * 100) : 0
  return n
}
