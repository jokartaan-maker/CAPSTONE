/** يبني "?a=1&b=2" متجاهلاً القيم الفارغة، ويرجع '' إذا لم يبقَ شيء */
export function toQuery(params: Record<string, string | number | undefined | null>): string {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
  }
  const s = qs.toString()
  return s ? `?${s}` : ''
}

/** الحقول التي تغيّرت فقط، حتى لا يُعاد التحقق من قيم لم يلمسها المستخدم */
export function changedFields<T extends object>(before: T, after: T): Partial<T> {
  const out: Partial<T> = {}
  for (const k of Object.keys(after) as (keyof T)[]) {
    if (JSON.stringify(before[k]) !== JSON.stringify(after[k])) out[k] = after[k]
  }
  return out
}

/** أول حرفين من الاسم بدون اللقب (د. / أ. / م.) */
export function initials(name?: string | null): string {
  const words = (name ?? '').split(' ').filter(w => w && !w.endsWith('.'))
  return words.slice(0, 2).map(w => w.replace(/^ال(?=..)/, '')[0]).join(' ') || '؟'
}
