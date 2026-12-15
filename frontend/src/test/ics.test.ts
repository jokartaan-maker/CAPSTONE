import { expect, it } from 'vitest'
import { buildIcs } from '../lib/ics'

const now = new Date('2026-12-15T08:00:00Z')
const unfold = (s: string) => s.replace(/\r\n /g, '').split('\r\n')

it('موعد بساعة يُكتب بالتوقيت العالمي مع تذكير قبل يوم', () => {
  const lines = unfold(buildIcs([{ id: 'd-3', date: new Date('2026-12-23T20:59:00Z'), title: 'التقرير المرحلي' }], now))
  expect(lines).toContain('DTSTART:20261223T205900Z')
  expect(lines).toContain('UID:d-3@capstone')
  expect(lines).toContain('TRIGGER:-P1D')
})

it('مهمة بلا ساعة تأخذ اليوم كاملاً، وتعبر نهاية السنة', () => {
  const lines = unfold(buildIcs([{ id: 't-1', date: new Date(2026, 11, 31), allDay: true, title: 'x' }], now))
  expect(lines).toContain('DTSTART;VALUE=DATE:20261231')
  expect(lines).toContain('DTEND;VALUE=DATE:20270101')
})

it('يهرّب الرموز الخاصة', () => {
  expect(unfold(buildIcs([{ id: 'a', date: now, title: 'أ, ب; ج\\د\nهـ' }], now))).toContain('SUMMARY:أ\\, ب\\; ج\\\\د\\nهـ')
})

it('لا سطر أطول من 75 بايت، ولا حرف عربي مقصوص', () => {
  const title = 'مراجعة مخطط قاعدة البيانات 🎓 '.repeat(8).trim()
  const ics = buildIcs([{ id: 'a', date: now, title }], now)
  for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  expect(unfold(ics)).toContain(`SUMMARY:${title}`)
})
