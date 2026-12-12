/* منطق الشهر المشترك بين صفحة التقويم وحقل اختيار التاريخ.
   الأسبوع يبدأ يوم السبت (الأسبوع الأكاديمي في سوريا)، والشبكة من اليمين لليسار. */

export const WEEKDAYS       = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة']
export const WEEKDAYS_SHORT = ['سبت', 'أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة']

/** ترتيب اليوم في أسبوع يبدأ بالسبت: السبت=0 … الجمعة=6 */
export const satIndex = (d: Date) => (d.getDay() + 1) % 7

/** كل أيام شبكة الشهر (أسابيع كاملة، تبدأ بالسبت) */
export function buildMonth(cursor: Date): Date[] {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
  const start = new Date(first)
  start.setDate(first.getDate() - satIndex(first))
  const last = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0)
  const weeks = Math.ceil((satIndex(first) + last.getDate()) / 7)
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const d = new Date(start); d.setDate(start.getDate() + i); return d
  })
}
