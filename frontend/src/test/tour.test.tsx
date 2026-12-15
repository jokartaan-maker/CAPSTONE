import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import { startTour } from '../components/tour/events'
import { placeCard, spotlight } from '../components/tour/place'
import { Tour } from '../components/tour/Tour'

const card = { width: 330, height: 160 }

it.each([
  ['قائمة طويلة يمين الشاشة', { top: 70, left: 1200, width: 240, height: 750 }, 1440, 900],
  ['زر أعلى شاشة الجوال',      { top: 10, left: 338, width: 36, height: 36 },   390, 844],
  ['بطاقة أسفل الشاشة',        { top: 600, left: 400, width: 700, height: 280 }, 1440, 900],
  ['هدف أطول من الشاشة',       { top: -50, left: 10, width: 370, height: 1500 }, 390, 844],
])('البطاقة تبقى داخل الشاشة: %s', (_, target, vw, vh) => {
  const hole = spotlight(target, vw, vh)
  const at = placeCard(hole, card, vw, vh)
  expect(at.left).toBeGreaterThanOrEqual(0)
  expect(at.top).toBeGreaterThanOrEqual(0)
  expect(at.left + card.width).toBeLessThanOrEqual(vw)
  expect(at.top + card.height).toBeLessThanOrEqual(vh)
})

beforeEach(() => {
  Element.prototype.getBoundingClientRect = () => ({ top: 10, left: 10, right: 110, bottom: 60, width: 100, height: 50 }) as DOMRect
})
const page = (userId: number) => render(
  <MemoryRouter initialEntries={['/student/dashboard']}>
    <section className="dx-queue" /><section className="dx-next" />
    <Tour role="student" userId={userId} />
  </MemoryRouter>)

it('تظهر مرة واحدة لكل حساب، وتعود عند الطلب', async () => {
  const user = userEvent.setup()
  const first = page(7)
  // العناصر الموجودة فقط: القائمة والبحث غير موجودين هنا
  expect((await screen.findByText(/1 من/)).textContent).toBe('1 من 2')
  await user.click(screen.getByText('التالي'))
  await user.click(screen.getByText('إنهاء الجولة'))
  expect(screen.queryByRole('dialog')).toBeNull()
  first.unmount()

  vi.useFakeTimers()
  const again = page(7)
  act(() => { vi.advanceTimersByTime(2000) })
  expect(screen.queryByRole('dialog')).toBeNull()
  act(() => startTour())
  act(() => { vi.advanceTimersByTime(400) })
  expect(screen.getByRole('dialog')).toBeTruthy()
  again.unmount()

  page(8)
  act(() => { vi.advanceTimersByTime(400) })
  expect(screen.getByRole('dialog')).toBeTruthy()
  vi.useRealTimers()
})
