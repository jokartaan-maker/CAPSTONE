import { act, render, renderHook, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, AUTH_EXPIRED_EVENT, request, setAuthToken } from '../api/client'
import { OfflineBar } from '../components/ui/OfflineBar'
import { useLoad } from '../hooks/useLoad'

const reply = (status: number, body: unknown) => vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status })))
const net = (type: 'online' | 'offline') => act(() => { window.dispatchEvent(new Event(type)) })
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); setAuthToken(null); setAuthToken(null, 'admin') })

it('شريط الإنترنت يظهر عند الانقطاع ويختفي بعد العودة', () => {
  vi.useFakeTimers()
  render(<OfflineBar />)
  net('online')
  expect(screen.getByRole('status').textContent).toBe('')
  net('offline')
  expect(screen.getByText(/لا يوجد اتصال/)).toBeTruthy()
  net('online')
  expect(screen.getByText('عاد الاتصال')).toBeTruthy()
  act(() => { vi.advanceTimersByTime(5100) })
  expect(screen.getByRole('status').textContent).toBe('')
})

it('صفحة فشل تحميلها تعيد المحاولة وحدها عند عودة الإنترنت، والناجحة لا', async () => {
  const fn = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue('بيانات')
  const { result } = renderHook(() => useLoad(fn, []))
  await waitFor(() => expect(result.current.error).toBe('تعذّر الاتصال بالخادم'))
  net('online')
  await waitFor(() => expect(result.current.data).toBe('بيانات'))
  net('online')
  expect(fn).toHaveBeenCalledTimes(2)
})

describe('طلبات الخادم', () => {
  it('كل بوابة ترسل رمزها هي', async () => {
    const fetch = reply(200, {})
    vi.stubGlobal('fetch', fetch)
    setAuthToken('S'); setAuthToken('A', 'admin')
    await request('/admin/terms'); await request('/student/ideas')
    const auth = (fetch.mock.calls as unknown as [string, RequestInit][]).map(c => (c[1].headers as Record<string, string>).Authorization)
    expect(auth).toEqual(['Bearer A', 'Bearer S'])
  })
  it('طلبان متطابقان معاً = اتصال واحد', async () => {
    const fetch = reply(200, { ok: 1 })
    vi.stubGlobal('fetch', fetch)
    await Promise.all([request('/student/ideas'), request('/student/ideas')])
    expect(fetch).toHaveBeenCalledOnce()
  })
  it('خطأ الحقول يصل كما أرسله الخادم', async () => {
    vi.stubGlobal('fetch', reply(422, { message: 'بيانات غير صحيحة', errors: { title: ['العنوان مطلوب'] } }))
    const err = await request('/student/ideas', { method: 'POST', body: {} }).catch(e => e as ApiError)
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ status: 422, errors: { title: ['العنوان مطلوب'] } })
  })
  it('401 ينهي جلسة الدور نفسه فقط', async () => {
    vi.stubGlobal('fetch', reply(401, { message: 'Unauthenticated.' }))
    setAuthToken('A', 'admin')
    const roles: string[] = []
    const on = (e: Event) => roles.push((e as CustomEvent<string>).detail)
    window.addEventListener(AUTH_EXPIRED_EVENT, on)
    await request('/admin/terms').catch(() => null)
    window.removeEventListener(AUTH_EXPIRED_EVENT, on)
    expect(roles).toEqual(['admin'])
  })
})
