import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AR, countAr, dayKey, daysUntil, normalizeAr, parseDate } from '../lib/format'
import { buildMonth, satIndex } from '../lib/calendar'
import { withoutTasks } from '../lib/tasks'

describe('صيغة العدد بالعربية', () => {
  it.each([[1, 'فريق واحد'], [2, 'فريقان'], [3, '3 فرق'], [10, '10 فرق'], [11, '11 فريقاً'], [99, '99 فريقاً'], [103, '103 فرق']])('%i', (n, text) => {
    expect(countAr(n, AR.team)).toBe(text)
  })
})

describe('التواريخ', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 15, 23, 30)) })
  afterEach(() => { vi.useRealTimers() })

  it('تاريخ بدون وقت يبقى في يومه مهما كانت المنطقة الزمنية', () => {
    expect(dayKey(parseDate('2026-12-20'))).toBe('2026-12-20')
  })
  it('يقرأ صيغة Laravel', () => {
    const d = parseDate('2026-12-20 10:30:00')
    expect([dayKey(d), d.getHours(), d.getMinutes()]).toEqual(['2026-12-20', 10, 30])
  })
  it('الأيام الباقية تقويمية وليست 24 ساعة', () => {
    expect(daysUntil('2026-12-15 23:59:00')).toBe(0)
    expect(daysUntil('2026-12-16 00:10:00')).toBe(1)
    expect(daysUntil('2026-12-13')).toBe(-2)
  })
})

describe('شبكة الشهر', () => {
  it.each([[2026, 11], [2027, 1], [2028, 1]])('%i/%i أسابيع كاملة تبدأ السبت وتضم كل الشهر', (y, m) => {
    const days = buildMonth(new Date(y, m, 1))
    expect(days.length % 7).toBe(0)
    expect(satIndex(days[0])).toBe(0)
    expect(days.filter(d => d.getMonth() === m)).toHaveLength(new Date(y, m + 1, 0).getDate())
  })
})

it('البحث يوحّد الهمزات والتاء المربوطة والتشكيل', () => {
  expect(normalizeAr('إدَارة الأُسرى')).toBe(normalizeAr('اداره الاسري'))
})

it('ملخص المهام يستبعد المحذوفة ويعيد حساب النسبة', () => {
  const s = { total: 4, todo: 2, in_progress: 1, done: 1, overdue: 1, progress: 25 }
  expect(withoutTasks(s, [{ status: 'todo', is_overdue: true }, { status: 'todo', is_overdue: false }]))
    .toEqual({ total: 2, todo: 0, in_progress: 1, done: 1, overdue: 0, progress: 50 })
  expect(withoutTasks(s, [])).toBe(s)
})
