import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { createMemoryRouter, Link, Outlet, RouterProvider, useNavigate } from 'react-router-dom'
import { expect, it } from 'vitest'
import { UnsavedGuard } from '../components/UnsavedGuard'
import { Modal } from '../components/ui/Modal'
import { hasUnsaved, useUnsaved } from '../lib/unsaved'

const ASK = 'لديك تعديلات لم تُحفظ'

function EditModal({ onClose }: { onClose: () => void }) {
  const [title, setTitle] = useState('قديم')
  return (
    <Modal title="تعديل" onClose={onClose} footer={<button onClick={onClose}>إلغاء</button>}>
      <input aria-label="العنوان" value={title} onChange={e => setTitle(e.target.value)} />
      <input type="search" aria-label="بحث" />
    </Modal>
  )
}
function Form() {
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  useUnsaved(!!text)
  return <>
    <textarea aria-label="رد" value={text} onChange={e => setText(e.target.value)} />
    <button onClick={() => setOpen(true)}>فتح</button>
    <button onClick={() => navigate('/x/login')}>انتهت الجلسة</button>
    {open && <EditModal onClose={() => setOpen(false)} />}
  </>
}
function app() {
  const router = createMemoryRouter([{
    element: <><UnsavedGuard /><Link to="/b">صفحة ب</Link><Outlet /></>,
    children: [{ path: '/a', element: <Form /> }, { path: '/b', element: <p>ب</p> }, { path: '/x/login', element: <p>دخول</p> }],
  }], { initialEntries: ['/b', '/a'], initialIndex: 1 })
  render(<RouterProvider router={router} />)
  return { router, user: userEvent.setup(), path: () => router.state.location.pathname }
}
const modal = () => screen.queryByRole('dialog', { name: 'تعديل' })

it('نافذة لم يتغيّر فيها شيء تُغلق مباشرة', async () => {
  const { user } = app()
  await user.click(screen.getByText('فتح'))
  await user.type(screen.getByLabelText('العنوان'), 'ب{Backspace}')
  await user.type(screen.getByLabelText('بحث'), 'كلمة')
  await user.keyboard('{Escape}')
  expect(modal()).toBeNull()
})

it('Escape وعلامة الإغلاق يسألان، و«متابعة الكتابة» تحفظ النص', async () => {
  const { user } = app()
  await user.click(screen.getByText('فتح'))
  await user.type(screen.getByLabelText('العنوان'), ' جديد')
  await user.keyboard('{Escape}')
  await user.click(await screen.findByText('متابعة الكتابة'))
  expect((screen.getByLabelText('العنوان') as HTMLInputElement).value).toBe('قديم جديد')

  await user.click(screen.getByRole('button', { name: 'إغلاق' }))
  await user.click(await screen.findByText('الخروج بدون حفظ'))
  await waitFor(() => expect(modal()).toBeNull())
  expect(hasUnsaved()).toBe(false)
})

it('زر «إلغاء» قرار صريح فلا يسأل', async () => {
  const { user } = app()
  await user.click(screen.getByText('فتح'))
  await user.type(screen.getByLabelText('العنوان'), 'x')
  await user.click(screen.getByRole('button', { name: 'إلغاء' }))
  expect(modal()).toBeNull()
  expect(screen.queryByText(ASK)).toBeNull()
})

it('يوقف الانتقال وزر الرجوع حتى يقرر المستخدم', async () => {
  const { user, router, path } = app()
  await user.type(screen.getByLabelText('رد'), 'نص')
  await user.click(screen.getByText('صفحة ب'))
  await user.click(await screen.findByText('متابعة الكتابة'))
  expect(path()).toBe('/a')

  await act(() => router.navigate(-1))
  await user.click(await screen.findByText('الخروج بدون حفظ'))
  await waitFor(() => expect(path()).toBe('/b'))
})

it('انتهاء الجلسة ينقل إلى صفحة الدخول بدون سؤال', async () => {
  const { user, path } = app()
  await user.type(screen.getByLabelText('رد'), 'نص')
  await user.click(screen.getByText('انتهت الجلسة'))
  expect(path()).toBe('/x/login')
})

it('إغلاق التبويب يُوقف فقط عند وجود كتابة', async () => {
  const { user } = app()
  const leave = () => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented }
  expect(leave()).toBe(false)
  await user.type(screen.getByLabelText('رد'), 'نص')
  expect(leave()).toBe(true)
})
