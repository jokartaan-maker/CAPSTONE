/* Shared Arabic date helpers (Latin digits, Levantine month names).
   ⚠️ كل تنسيق تاريخ في الواجهة يمر من هنا — لا تستخدم toLocaleDateString مباشرة. */

const LOCALE = 'ar-SY-u-nu-latn'

type DateInput = string | number | Date

/** يحوّل أي قيمة تاريخ إلى Date: نصوص الخادم تمر عبر parseDate (تاريخ فقط = منتصف الليل المحلي) */
export function toDate(v: DateInput): Date {
  return typeof v === 'string' ? parseDate(v) : new Date(v)
}

const rtf = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' })

/** "الآن"، "قبل 5 دقائق"، "أمس"… */
export function timeAgo(iso: DateInput): string {
  const d = toDate(iso)
  const diff = (d.getTime() - Date.now()) / 1000
  const abs = Math.abs(diff)
  if (abs < 45) return 'الآن'
  if (abs < 3600)        return rtf.format(Math.round(diff / 60), 'minute')
  if (abs < 86400)       return rtf.format(Math.round(diff / 3600), 'hour')
  if (abs < 86400 * 7)   return rtf.format(Math.round(diff / 86400), 'day')
  if (abs < 86400 * 30)  return rtf.format(Math.round(diff / (86400 * 7)), 'week')
  return formatDate(d)
}

/** "13 كانون الأول 2026" */
export function formatDate(iso: DateInput, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }): string {
  return new Intl.DateTimeFormat(LOCALE, opts).format(toDate(iso))
}

/** "10:30 ص" */
export function formatTime(iso: DateInput): string {
  return new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit' }).format(toDate(iso))
}

/** "13 كانون الأول" — للتواريخ القريبة داخل البطاقات والقوائم */
export function formatDayMonth(iso: DateInput): string {
  return formatDate(iso, { day: 'numeric', month: 'long' })
}

/** "13 كانون الأول، 10:30 ص" */
export function formatDayMonthTime(iso: DateInput): string {
  return formatDate(iso, { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })
}

/** "13 كانون الأول 2026، 10:30 ص" — مواعيد التسليم */
export function formatDateTime(iso: DateInput): string {
  return formatDate(iso, { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}

/** تاريخ اليوم المحلي "YYYY-MM-DD" (لخاصية min في حقول التاريخ؛ toISOString يعطي تاريخ UTC) */
export function todayKey(): string {
  return dayKey(new Date())
}

/** "اليوم"، "غداً"، "بعد 3 أيام"، "منذ يومين" */
export function daysLeftLabel(days: number): string {
  if (days === 0) return 'اليوم'
  return rtf.format(days, 'day')
}

/** local YYYY-MM-DD key (no timezone shift) */
export function dayKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/** Parses "2026-12-20" as a local date, and "2026-12-20 10:30:00" (Laravel) / ISO timestamps in every browser. */
export function parseDate(s: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return new Date(`${s}T00:00:00`)
  return new Date(/^\d{4}-\d{2}-\d{2} \d/.test(s) ? s.replace(' ', 'T') : s)
}

/** Arabic search normalization: strips tashkeel/tatweel and unifies alef/ya/ta-marbuta. */
export function normalizeAr(s: string): string {
  return s
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .trim()
}

/** كم يوماً تقويمياً بقي حتى الموعد (0 = اليوم، سالب = مضى) */
export function daysUntil(iso: DateInput): number {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  return Math.round((day(toDate(iso)) - day(new Date())) / 86400000)
}

/** صيغة العدد بالعربية: countAr(2, ['فريق', 'فريقان', 'فرق', 'فريقاً']) ← "فريقان"، و3 ← "3 فرق"، و11 ← "11 فريقاً" */
export function countAr(n: number, [one, two, few, many]: readonly [string, string, string, string]): string {
  if (n === 1) return one
  if (n === 2) return two
  const r = n % 100
  return `${n} ${r >= 3 && r <= 10 ? few : r >= 11 ? many : one}`
}
export const AR = {
  day:     ['يوم واحد', 'يومان', 'أيام', 'يوماً'],
  team:    ['فريق واحد', 'فريقان', 'فرق', 'فريقاً'],
  student: ['طالب واحد', 'طالبان', 'طلاب', 'طالباً'],
  task:    ['مهمة واحدة', 'مهمتان', 'مهام', 'مهمة'],
  seat:    ['مكان واحد', 'مكانان', 'أماكن', 'مكاناً'],
  idea:    ['فكرة واحدة', 'فكرتان', 'أفكار', 'فكرة'],
  request: ['طلب واحد', 'طلبان', 'طلبات', 'طلباً'],
} as const
