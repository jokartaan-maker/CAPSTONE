import { useEffect } from 'react'
import { matchPath, useLocation } from 'react-router-dom'

/** عنوان تبويب المتصفح لكل صفحة. الأدق أولاً: /teams/:id/tasks قبل /teams/:id */
const TITLES: [string, string][] = [
  ['/', 'اختر بوابتك'],
  ['/privacy', 'سياسة الخصوصية'], ['/terms', 'شروط الاستخدام'],
  ['/:role/login', 'تسجيل الدخول'], ['/:role/register', 'إنشاء حساب'],
  ['/:role/forgot-password', 'استعادة كلمة المرور'], ['/:role/reset-password', 'كلمة مرور جديدة'],
  ['/:role/dashboard', 'نظرة عامة'], ['/:role/profile', 'ملفي الشخصي'], ['/:role/calendar', 'التقويم والمواعيد'],

  ['/student/ideas', 'بنك الأفكار'], ['/student/ideas/:id', 'تفاصيل الفكرة'], ['/student/my-ideas', 'أفكاري'],
  ['/student/teams/explore', 'استكشاف الفرق'], ['/student/my-team', 'فريقي'], ['/student/join-requests', 'طلبات الانضمام'],
  ['/student/team/tasks', 'مهام الفريق'], ['/student/reports', 'التقارير والملفات'], ['/student/reports/:id', 'تفاصيل التسليم'],
  ['/student/supervisor-notes', 'ملاحظات المشرف'], ['/student/supervisor-notes/:id', 'تفاصيل الملاحظة'],
  ['/student/final-grade', 'علامتي النهائية'], ['/student/account', 'حسابي والإشعارات'],

  ['/supervisor/teams', 'فرقي'], ['/supervisor/teams/:id/tasks', 'مهام الفريق'], ['/supervisor/teams/:id', 'تفاصيل الفريق'],
  ['/supervisor/submissions', 'التسليمات'], ['/supervisor/notes', 'ملاحظاتي'], ['/supervisor/notes/:id', 'تفاصيل الملاحظة'],

  ['/committee/ideas', 'مراجعة الأفكار'], ['/committee/ideas/:id', 'مراجعة فكرة'],
  ['/committee/evaluations', 'تقييم العروض'], ['/committee/evaluations/:id', 'تقييم فريق'], ['/committee/deadlines', 'مراحل التسليم'],

  ['/admin/statistics', 'الإحصائيات'], ['/admin/supervisors', 'المشرفون'], ['/admin/students', 'الطلاب'],
  ['/admin/committee', 'أعضاء اللجنة'], ['/admin/terms', 'الفصول الدراسية'],
]

const rgb = (c: string) => {
  const p = c.match(/-?[\d.]+(?:e-?\d+)?/g)!.slice(0, 3).map(Number)
  return `rgb(${p.map(v => Math.round(c.startsWith('color(') ? v * 255 : v)).join(',')})`
}

/** الشعار بألوان البوابة الحالية (نفس متغيرات CapstoneMark) */
function drawIcon() {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (!link) return
  const probe = document.createElement('i')
  document.body.append(probe)
  const read = (v: string) => { probe.style.color = `var(${v})`; return rgb(getComputedStyle(probe).color) }
  const a = read('--mark-a'), b = read('--mark-b'), accent = read('--mark-accent')
  probe.remove()
  link.href = 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>` +
    `<rect width="40" height="40" rx="11" fill="url(#g)"/><path d="M20 6.6 35 13.4 20 20.2 5 13.4Z" fill="#fff"/><path d="M11.5 16.8v5c0 2.1 3.8 3.8 8.5 3.8s8.5-1.7 8.5-3.8v-5L20 20.7Z" fill="#fff" fill-opacity=".78"/>` +
    `<path d="M13.6 30 18.2 34.2 26.8 26.6" fill="none" stroke="${accent}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`)
}

export function usePageMeta() {
  const { pathname } = useLocation()
  useEffect(() => {
    const title = TITLES.find(([path]) => matchPath(path, pathname))?.[1] ?? 'الصفحة غير موجودة'
    document.title = `${title} · Capstone`
  }, [pathname])
  const role = pathname.split('/')[1]
  useEffect(drawIcon, [role])
}
