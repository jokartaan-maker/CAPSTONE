import { Component, Suspense, type ErrorInfo, type ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { EmptyState } from './ui/EmptyState'
import { Spinner } from './ui/Spinner'

interface Props { children: ReactNode; /** عند تغيّره تُعاد المحاولة تلقائياً (مسار الصفحة) */ resetKey?: string; full?: boolean }

/** نُشرت نسخة جديدة أو انقطع الاتصال، فلم يجد المتصفح ملف الصفحة */
const isLoadError = (e: Error) => /dynamically imported module|Importing a module script failed|error loading/i.test(e.message)

/** خطأ برمجي في صفحة لا يُسقط التطبيق كله: تظهر رسالة مكانها وتبقى القائمة تعمل */
export class ErrorBoundary extends Component<Props, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) { return { error } }

  componentDidCatch(error: Error, info: ErrorInfo) { console.error(error, info.componentStack) }

  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null })
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const load = isLoadError(error)
    return (
      <div className={`page-error${this.props.full ? ' page-error--full' : ''}`}>
        <EmptyState card art="error"
          title={load ? 'تعذّر تحميل الصفحة' : 'حدث خطأ في هذه الصفحة'}
          text={load ? 'قد يكون الاتصال انقطع أو صدرت نسخة جديدة. أعد تحميل الصفحة.' : 'بياناتك محفوظة على الخادم. أعد المحاولة، أو انتقل إلى صفحة أخرى.'}
          action={load
            ? { label: 'إعادة التحميل', onClick: () => window.location.reload() }
            : { label: 'إعادة المحاولة', onClick: () => this.setState({ error: null }) }}
          secondary={{ label: 'الصفحة الأولى', onClick: () => window.location.assign('/') }} />
      </div>
    )
  }
}

/** مكان الصفحة داخل هيكل البوابة */
export function PageOutlet() {
  const { pathname } = useLocation()
  return (
    <ErrorBoundary resetKey={pathname}>
      <Suspense fallback={<div className="page-error"><Spinner /></div>}>
        <Outlet />
      </Suspense>
    </ErrorBoundary>
  )
}
