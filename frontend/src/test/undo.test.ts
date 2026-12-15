import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { createElement } from 'react'
import { Toaster } from '../components/ui/Toast'
import { deleteWithUndo, flushDeletes, useHidden } from '../lib/undo'

beforeEach(() => { vi.useFakeTimers() })
afterEach(async () => { await flushDeletes(); vi.useRealTimers() })

function remove(key: string, commit = vi.fn(() => Promise.resolve())) {
  render(createElement(Toaster))
  const { result } = renderHook(() => useHidden())
  act(() => deleteWithUndo({ key, message: `حُذفت ${key}`, commit }))
  return { commit, hidden: () => result.current(key) }
}

it('يختفي فوراً ولا يُرسل الحذف إلا بعد انتهاء المهلة', async () => {
  const { commit, hidden } = remove('a')
  expect(hidden()).toBe(true)
  await act(() => vi.advanceTimersByTimeAsync(5000))
  expect(commit).not.toHaveBeenCalled()
  await act(() => vi.advanceTimersByTimeAsync(2000))
  expect(commit).toHaveBeenCalledOnce()
})

it('«تراجع» يعيد العنصر ولا يُرسل شيء أبداً', async () => {
  const { commit, hidden } = remove('b')
  act(() => screen.getByRole('button', { name: 'تراجع' }).click())
  expect(hidden()).toBe(false)
  await act(() => vi.advanceTimersByTimeAsync(20000))
  expect(commit).not.toHaveBeenCalled()
})

it('رفض الخادم يعيد العنصر إلى القائمة', async () => {
  const { hidden } = remove('c', vi.fn(() => Promise.reject(new Error('500'))))
  await act(() => vi.advanceTimersByTimeAsync(7000))
  expect(hidden()).toBe(false)
  expect(screen.getByText('لم يتم الحذف')).toBeTruthy()
})
