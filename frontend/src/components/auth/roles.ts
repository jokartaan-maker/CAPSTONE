import { useLayoutEffect, type MouseEvent } from 'react'
import { useLocation, type NavigateFunction } from 'react-router-dom'
import type { IconName } from '../ui/icons'

export type RoleKey = 'student' | 'supervisor' | 'committee' | 'admin'

export interface RoleInfo {
  key:        RoleKey
  title:      string
  portal:     string
  icon:       IconName
  /** سطر واحد على بوابة الدور في الصفحة الأولى */
  short:      string
  /** العنوان والنص على لوحة الدور بجانب النموذج */
  panelTitle: string
  panelText:  string
  loginIntro: string
  /** اللجنة والإدارة بلا تسجيل ذاتي: الخادم لا يوفّره لهما */
  canRegister: boolean
  accountNote?: string
}

export const ROLES: Record<RoleKey, RoleInfo> = {
  student: {
    key: 'student', title: 'الطالب', portal: 'بوابة الطالب', icon: 'user',
    short:      'كوّن فريقك وتابع مهام مشروعك وتسليماته.',
    panelTitle: 'مشروع تخرّجك، من الفكرة إلى العلامة',
    panelText:  'فريقك ومهامك وتسليماتك وملاحظات مشرفك في مكان واحد.',
    loginIntro: 'أدخل بيانات حسابك لمتابعة فريقك ومشروعك.',
    canRegister: true,
  },
  supervisor: {
    key: 'supervisor', title: 'المشرف الأكاديمي', portal: 'بوابة المشرف الأكاديمي', icon: 'message',
    short:      'راجع تسليمات فرقك وقيّمها ووجّه العمل.',
    panelTitle: 'كل فرقك أمامك، وكل تسليم في وقته',
    panelText:  'راجع التقارير وضع الدرجات واكتب ملاحظاتك دون مراسلات متفرقة.',
    loginIntro: 'أدخل بيانات حسابك الأكاديمي لمتابعة فرقك.',
    canRegister: true,
  },
  committee: {
    key: 'committee', title: 'اللجنة العلمية', portal: 'بوابة اللجنة العلمية', icon: 'checkCircle',
    short:      'ادرس مقترحات المشاريع وصوّت عليها.',
    panelTitle: 'قرار علمي واضح لكل مقترح',
    panelText:  'ادرس الأفكار المقدَّمة وصوّت عليها وتابع تقييم المشاريع.',
    loginIntro: 'أدخل بيانات حسابك لمتابعة المقترحات والتقييم.',
    canRegister: false,
    accountNote: 'الحساب تنشئه الإدارة',
  },
  admin: {
    key: 'admin', title: 'مدير النظام', portal: 'بوابة مدير النظام', icon: 'shield',
    short:      'أدر الحسابات والفصول ومواعيد المنصة.',
    panelTitle: 'إدارة الفصل الدراسي من شاشة واحدة',
    panelText:  'الحسابات واللجنة والفصول والإحصائيات، بصلاحيات كاملة.',
    loginIntro: 'أدخل بيانات حسابك الإداري المعتمد.',
    canRegister: false,
    accountNote: 'الحساب تمنحه الجامعة',
  },
}

export const ROLE_LIST = Object.values(ROLES)

/** يضع الدور على <html> بحسب الرابط، فتأخذ البوابة كلها لونه (roles.css) */
export function usePortalRole() {
  const segment = useLocation().pathname.split('/')[1]
  useLayoutEffect(() => {
    const root = document.documentElement
    if (segment in ROLES) root.dataset.role = segment
    else delete root.dataset.role
  }, [segment])
}

/**
 * بوابة الدور تتحوّل إلى لوحة صفحة الدخول (View Transitions).
 * في المتصفحات التي لا تدعمها، أو عند طلب تقليل الحركة، يعمل الرابط كالمعتاد.
 */
export function openGate(e: MouseEvent<HTMLAnchorElement>, to: string, navigate: NavigateFunction) {
  const doc = document as Document & { startViewTransition?: (cb: () => void | Promise<void>) => { finished: Promise<void> } }
  if (!doc.startViewTransition || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  e.preventDefault()

  const root = document.documentElement
  const gate = e.currentTarget.closest<HTMLElement>('.gate')
  root.classList.add('gate-morph')
  if (gate) gate.style.setProperty('view-transition-name', 'auth-panel')
  const done = () => root.classList.remove('gate-morph')
  doc.startViewTransition(async () => {
    navigate(to)
    // الانتقال غير متزامن: لقطة «بعد» تؤخذ عندما تختفي البوابة فعلاً
    for (let i = 0; i < 40 && gate?.isConnected; i++) await new Promise(r => setTimeout(r, 5))
  }).finished.then(done, done)
}
