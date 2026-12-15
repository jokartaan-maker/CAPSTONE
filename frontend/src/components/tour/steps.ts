import type { AuthRole } from '../../api/client'

export interface TourStep {
  /** أول عنصر ظاهر منها هو الهدف: القائمة على الشاشة الكبيرة، وزرها على الجوال */
  target: string[]
  title:  string
  text:   string
}

const ROLE_TEXT: Record<AuthRole, { nav: string; queue: string; next: string; search: string }> = {
  student: {
    nav:    'من هنا تصل إلى بنك الأفكار وفريقك ومهامك وتقاريرك وعلامتك النهائية.',
    queue:  'المهام والدعوات والملاحظات التي تنتظر منك خطوة، والأكثر إلحاحاً أولاً. اضغط أي سطر لتفتحه مباشرة.',
    next:   'أقرب موعد تسليم لفريقك وكم بقي له. كل المواعيد في صفحة التقويم.',
    search: 'ابحث عن فكرة أو فريق أو مهمة من أي صفحة.',
  },
  supervisor: {
    nav:    'من هنا تصل إلى فرقك وتسليماتهم وملاحظاتك لهم.',
    queue:  'الفرق التي تنتظر اعتمادك والتسليمات التي تنتظر تقييمك، والأكثر إلحاحاً أولاً.',
    next:   'أقرب موعد تسليم، وكم فريقاً من فرقك سلّم حتى الآن.',
    search: 'ابحث عن فريق أو تسليم أو ملاحظة من أي صفحة.',
  },
  committee: {
    nav:    'من هنا تصل إلى مراجعة الأفكار وتقييم العروض ومراحل التسليم.',
    queue:  'الأفكار التي تنتظر صوتك والفرق التي تنتظر تقييمك، والأكثر إلحاحاً أولاً.',
    next:   'أقرب موعد تسليم، وكم فريقاً سلّم حتى الآن.',
    search: 'ابحث عن فكرة أو فريق من أي صفحة.',
  },
  admin: {
    nav:    'من هنا تدير حسابات المشرفين والطلاب واللجنة، والفصول، وتتابع الإحصائيات.',
    queue:  'طلبات التسجيل وكل ما ينتظر قراراً من الإدارة، والأكثر إلحاحاً أولاً.',
    next:   'أقرب موعد تسليم في الفصل الحالي، وكم فريقاً سلّم حتى الآن.',
    search: 'ابحث عن مشرف أو طالب من أي صفحة.',
  },
}

export function tourSteps(role: AuthRole): TourStep[] {
  const t = ROLE_TEXT[role]
  const keyboard = window.matchMedia('(hover: hover)').matches      // لا اختصارات على الجوال
  return [
    { target: ['.app-shell > aside nav', '.nav-toggle'], title: 'قائمة البوابة', text: t.nav },
    { target: ['.dx-queue'],   title: 'ما يحتاجك الآن', text: t.queue },
    { target: ['.dx-next'],    title: 'الموعد القادم',  text: t.next },
    { target: ['.cp-trigger'], title: 'البحث السريع',   text: keyboard ? `${t.search} اختصاره Ctrl + K.` : t.search },
    { target: ['.nb-wrap'],    title: 'الإشعارات',      text: 'يصلك هنا كل جديد. لإعادة هذه الجولة اضغط اسمك أسفل القائمة.' },
  ]
}
