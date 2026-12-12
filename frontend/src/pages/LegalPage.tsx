import { useEffect, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { HeaderBrand } from '../components/ui/HeaderBrand'
import './LegalPage.css'

import { formatDate } from '../lib/format'
/* ════════════════════════════════════════
   سياسة الخصوصية وشروط الاستخدام
   المحتوى مكتوب حسب ما تجمعه المنصة وتفعله فعلياً (حقول التسجيل، الملفات، الجلسات، رمز الاستعادة).
   ⚠️ يُراجع من إدارة الجامعة قبل الإطلاق الرسمي.
════════════════════════════════════════ */

type LegalKind = 'privacy' | 'terms'

interface Section { id: string; title: string; body: ReactNode }

const LAST_UPDATED = '2026-12-13'

const PRIVACY: Section[] = [
  {
    id: 'intro', title: 'مقدّمة',
    body: <p>
      توضّح هذه السياسة البيانات التي تجمعها منصة Capstone لإدارة مشاريع التخرج، ولماذا نجمعها،
      ومن يستطيع رؤيتها، وكيف نحميها. المنصة مخصّصة لطلاب الجامعة ومشرفيها، وتُستخدم فقط لأغراض أكاديمية.
    </p>,
  },
  {
    id: 'data', title: 'البيانات التي نجمعها',
    body: <>
      <p><strong>للطلاب:</strong> الاسم، البريد الإلكتروني، الرقم الجامعي، القسم، السنة الدراسية، المهارات، ورقم الهاتف إن أضفته.</p>
      <p><strong>للمشرفين:</strong> الاسم، البريد الإلكتروني، الرقم الوظيفي، اللقب العلمي، القسم، التخصص والاهتمامات البحثية، ورقم الهاتف إن أضفته.</p>
      <p><strong>بيانات العمل على المشروع:</strong> الفرق وأعضاؤها، الأفكار المقترحة، المهام وحالاتها، ملفات التسليم وملاحظاتها، ملاحظات المشرف والردود عليها، والتقييمات.</p>
      <p><strong>بيانات تقنية:</strong> رمز جلسة الدخول، وتفضيل المظهر (فاتح أو داكن) المحفوظ في متصفحك.</p>
    </>,
  },
  {
    id: 'use', title: 'كيف نستخدم البيانات',
    body: <ul>
      <li>تشكيل الفرق وربطها بالأفكار والمشرفين.</li>
      <li>متابعة تقدّم المشروع: المهام، مواعيد التسليم، والملاحظات.</li>
      <li>تمكين المشرف من مراجعة التسليمات وتقييمها.</li>
      <li>إرسال رسائل ضرورية فقط، مثل رمز استعادة كلمة المرور وإشعار تغييرها.</li>
    </ul>,
  },
  {
    id: 'visibility', title: 'من يرى بياناتك',
    body: <ul>
      <li><strong>الطلاب الآخرون:</strong> يرون اسمك وقسمك وسنتك ومهاراتك عند البحث عن أعضاء للفرق، ولا يرون رقم هاتفك.</li>
      <li><strong>أعضاء فريقك:</strong> يرون بريدك الإلكتروني ومهامك وتسليمات الفريق.</li>
      <li><strong>مشرف الفريق:</strong> يرى بيانات أعضاء فرقه وتسليماتهم ومهامهم فقط، وليس فرق المشرفين الآخرين.</li>
      <li><strong>ملفات التسليم:</strong> محفوظة في مساحة خاصة على الخادم، ولا يحمّلها إلا أعضاء الفريق ومشرفه.</li>
    </ul>,
  },
  {
    id: 'security', title: 'حماية البيانات',
    body: <ul>
      <li>كلمات المرور تُخزَّن مشفّرة، ولا يستطيع أحد قراءتها، بما في ذلك إدارة المنصة.</li>
      <li>رمز استعادة كلمة المرور صالح 10 دقائق، ويُلغى بعد 5 محاولات خاطئة.</li>
      <li>جلسة الدخول تنتهي بعد يوم، أو 30 يوماً إذا اخترت «تذكّرني».</li>
      <li>تغيير كلمة المرور يُخرجك من جميع الأجهزة الأخرى.</li>
    </ul>,
  },
  {
    id: 'retention', title: 'مدة الاحتفاظ',
    body: <p>
      نحتفظ ببيانات المشروع طوال الفصل الدراسي وما تحتاجه الجامعة بعده لأغراض التقييم والأرشفة الأكاديمية.
      إصدارات التسليم السابقة لا تُحذف عند رفع إصدار جديد، حتى يبقى سجل العمل كاملاً.
    </p>,
  },
  {
    id: 'rights', title: 'حقوقك',
    body: <ul>
      <li>تعديل بياناتك الشخصية من صفحة «حسابي».</li>
      <li>تغيير كلمة المرور في أي وقت.</li>
      <li>طلب تصحيح أو حذف بياناتك عبر التواصل مع إدارة المنصة في الجامعة.</li>
    </ul>,
  },
]

const TERMS: Section[] = [
  {
    id: 'accept', title: 'قبول الشروط',
    body: <p>
      بإنشاء حساب أو استخدام منصة Capstone فأنت توافق على هذه الشروط وعلى سياسة الخصوصية.
      إذا لم توافق عليها فلا تستخدم المنصة.
    </p>,
  },
  {
    id: 'accounts', title: 'الحسابات',
    body: <ul>
      <li>التسجيل متاح لطلاب الجامعة ومشرفيها فقط، وبيانات التسجيل يجب أن تكون صحيحة.</li>
      <li>حساب المشرف لا يعمل إلا بعد موافقة إدارة الجامعة على طلب التسجيل.</li>
      <li>أنت مسؤول عن سرّية كلمة مرورك وعن كل ما يحدث من حسابك.</li>
      <li>يحق للإدارة تعطيل أي حساب يخالف هذه الشروط.</li>
    </ul>,
  },
  {
    id: 'teams', title: 'الفرق والأفكار',
    body: <ul>
      <li>الطالب عضو في فريق واحد فقط في كل فصل دراسي.</li>
      <li>كل فكرة معتمدة يعمل عليها فريق واحد فقط.</li>
      <li>قائد الفريق مسؤول عن إدارة الأعضاء والمهام، ولا يغادر الفريق قبل نقل القيادة لعضو آخر.</li>
      <li>اعتماد الفريق أو رفضه قرار يعود للمشرف الأكاديمي.</li>
    </ul>,
  },
  {
    id: 'submissions', title: 'التسليمات والأمانة العلمية',
    body: <ul>
      <li>الملفات المرفوعة يجب أن تكون من عمل الفريق، مع الإشارة إلى أي مصدر خارجي.</li>
      <li>الانتحال أو رفع عمل الغير يخضع لأنظمة الجامعة التأديبية.</li>
      <li>التسليم المتأخر يُقبل فقط إذا سمحت به المرحلة، ويُعلَّم على أنه متأخر.</li>
      <li>بعد تقييم التسليم لا يمكن رفع إصدار جديد، إلا إذا أعاده المشرف للتعديل.</li>
    </ul>,
  },
  {
    id: 'conduct', title: 'الاستخدام المقبول',
    body: <ul>
      <li>استخدام المنصة لأغراض المشروع الأكاديمي فقط.</li>
      <li>التعامل باحترام في الملاحظات والردود.</li>
      <li>عدم رفع ملفات ضارّة أو محتوى مخالف لأنظمة الجامعة.</li>
      <li>عدم محاولة الوصول إلى بيانات فرق أو حسابات أخرى.</li>
    </ul>,
  },
  {
    id: 'ip', title: 'الملكية الفكرية',
    body: <p>
      حقوق المشروع وملفاته تخضع لأنظمة الجامعة الخاصة بمشاريع التخرج.
      رفع الملفات على المنصة لا ينقل ملكيتها إلى إدارة المنصة.
    </p>,
  },
  {
    id: 'changes', title: 'تعديل الشروط',
    body: <p>
      قد نحدّث هذه الشروط عند تطوير المنصة، ويظهر تاريخ آخر تحديث أعلى الصفحة.
      استمرارك في استخدام المنصة بعد التحديث يعني موافقتك على النسخة الجديدة.
    </p>,
  },
]

const CONTENT: Record<LegalKind, { title: string; sub: string; sections: Section[] }> = {
  privacy: { title: 'سياسة الخصوصية', sub: 'ما البيانات التي نجمعها، ومن يراها، وكيف نحميها.', sections: PRIVACY },
  terms:   { title: 'شروط الاستخدام', sub: 'القواعد التي تنظّم استخدام منصة مشاريع التخرج.',   sections: TERMS },
}

export function LegalPage({ kind }: { kind: LegalKind }) {
  const navigate = useNavigate()
  const { title, sub, sections } = CONTENT[kind]

  useEffect(() => {
    document.title = `${title} · Capstone`
    window.scrollTo(0, 0)
  }, [title])

  return (
    <div className="lg-shell">
      <header className="lg-topbar">
        <button type="button" className="lg-back" onClick={() => navigate(-1)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M19 12H5M12 5l-7 7 7 7"/>
          </svg>
          رجوع
        </button>
        <HeaderBrand />
      </header>

      <main className="lg-main">
        <nav className="lg-switch" aria-label="الصفحات القانونية">
          <Link to="/privacy" className={kind === 'privacy' ? 'active' : ''} aria-current={kind === 'privacy' ? 'page' : undefined}>سياسة الخصوصية</Link>
          <Link to="/terms"   className={kind === 'terms'   ? 'active' : ''} aria-current={kind === 'terms'   ? 'page' : undefined}>شروط الاستخدام</Link>
        </nav>

        <div className="lg-head">
          <h1 className="lg-title">{title}</h1>
          <p className="lg-sub">{sub}</p>
          <p className="lg-updated">آخر تحديث: {formatDate(LAST_UPDATED)}</p>
        </div>

        <div className="lg-layout">
          <aside className="lg-toc" aria-label="محتويات الصفحة">
            <div className="lg-toc-title">المحتويات</div>
            <ol>
              {sections.map(s => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}
            </ol>
          </aside>

          <article className="lg-article">
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} className="lg-section">
                <h2><span className="lg-num">{i + 1}</span>{s.title}</h2>
                {s.body}
              </section>
            ))}
            <p className="lg-contact">
              لأي استفسار عن هذه الصفحة، تواصل مع إدارة المنصة في الجامعة.
            </p>
          </article>
        </div>
      </main>
    </div>
  )
}
