/** ملف مواعيد iCalendar (.ics) يفتحه تقويم الجوال وGoogle وOutlook */
export interface IcsEvent {
  id:       string
  date:     Date
  allDay?:  boolean
  title:    string
  details?: string
}

const pad = (n: number) => String(n).padStart(2, '0')
const day = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
const utc = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '')
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/[;,]/g, '\\$&').replace(/\r?\n/g, '\\n')

/** المعيار يحدد السطر بـ 75 بايت، والحرف العربي بايتان، ولا يجوز قص حرف من وسطه */
function fold(line: string): string {
  const bytes = new TextEncoder()
  let out = '', size = 0
  for (const ch of line) {
    const n = bytes.encode(ch).length
    if (size + n > 74) { out += '\r\n '; size = 1 }
    out += ch; size += n
  }
  return out
}

export function buildIcs(events: IcsEvent[], now = new Date()): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Capstone//Deadlines//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Capstone']
  for (const e of events) {
    const tomorrow = new Date(e.date.getFullYear(), e.date.getMonth(), e.date.getDate() + 1)
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.id}@capstone`,       // ثابت: استيراد الملف مرة ثانية يحدّث الموعد ولا يكرره
      `DTSTAMP:${utc(now)}`,
      ...(e.allDay
        ? [`DTSTART;VALUE=DATE:${day(e.date)}`, `DTEND;VALUE=DATE:${day(tomorrow)}`]
        : [`DTSTART:${utc(e.date)}`, `DTEND:${utc(e.date)}`]),
      `SUMMARY:${esc(e.title)}`,
      ...(e.details ? [`DESCRIPTION:${esc(e.details)}`] : []),
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'TRIGGER:-P1D', 'END:VALARM',
      'END:VEVENT',
    )
  }
  return [...lines, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n'
}
