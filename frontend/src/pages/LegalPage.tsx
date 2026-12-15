import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { HeaderBrand } from '../components/ui/HeaderBrand'
import { Icon, type IconName } from '../components/ui/icons'
import { formatDate } from '../lib/format'
import './LegalPage.css'

/* ════════════════════════════════════════
   سياسة الخصوصية وشروط الاستخدام
   المحتوى مكتوب حسب ما تجمعه المنصة وتفعله فعلياً (حقول التسجيل، الملفات، الجلسات، رمز الاستعادة).
   ⚠️ يُراجع من إدارة الجامعة قبل الإطلاق الرسمي.
════════════════════════════════════════ */

type LegalKind = 'privacy' | 'terms'

interface Section { id: string; title: string; body: ReactNode }

const LAST_UPDATED = '2026-12-13'

/** صفوف «العنوان: الشرح» داخل القسم */
function Rows({ items }: { items: { icon: IconName; term: string; desc: ReactNode }[] }) {
  return (
    <dl className="lg-rows">
      {items.map(i => (
        <div key={i.term}>
          <dt><span className="lg-row-icon"><Icon name={i.icon} size={17} /></span>{i.term}</dt>
          <dd>{i.desc}</dd>
        </div>
      ))}
    </dl>
  )
}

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
    body: <Rows items={[
      { icon: 'user',     term: 'للطلاب',               desc: 'الاسم، البريد الإلكتروني، الرقم الجامعي، القسم، السنة الدراسية، المهارات، ورقم الهاتف إن أضفته.' },
      { icon: 'shield',   term: 'للمشرفين',             desc: 'الاسم، البريد الإلكتروني، الرقم الوظيفي، اللقب العلمي، القسم، التخصص والاهتمامات البحثية، ورقم الهاتف إن أضفته.' },
      { icon: 'file',     term: 'بيانات العمل على المشروع', desc: 'الفرق وأعضاؤها، الأفكار المقترحة، المهام وحالاتها، ملفات التسليم وملاحظاتها، ملاحظات المشرف والردود عليها، والتقييمات.' },
      { icon: 'info',     term: 'بيانات تقنية',          desc: 'رمز جلسة الدخول، وتفضيل المظهر (فاتح أو داكن) المحفوظ في متصفحك.' },
    ]} />,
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
    body: <Rows items={[
      { icon: 'users',  term: 'الطلاب الآخرون', desc: 'يرون اسمك وقسمك وسنتك ومهاراتك عند البحث عن أعضاء للفرق، ولا يرون رقم هاتفك.' },
      { icon: 'home',   term: 'أعضاء فريقك',    desc: 'يرون بريدك الإلكتروني ومهامك وتسليمات الفريق.' },
      { icon: 'shield', term: 'مشرف الفريق',    desc: 'يرى بيانات أعضاء فرقه وتسليماتهم ومهامهم فقط، وليس فرق المشرفين الآخرين.' },
      { icon: 'file',   term: 'ملفات التسليم',  desc: 'محفوظة في مساحة خاصة على الخادم، ولا يحمّلها إلا أعضاء الفريق ومشرفه.' },
    ]} />,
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

interface Page { title: string; sub: string; sections: Section[]; brief: { icon: IconName; title: string; text: string; to: string }[] }

/* «باختصار»: كل بطاقة تلخّص بنداً موجوداً في النص وتأخذ إليه */
const CONTENT: Record<LegalKind, Page> = {
  privacy: {
    title: 'سياسة الخصوصية', sub: 'ما البيانات التي نجمعها، ومن يراها، وكيف نحميها.', sections: PRIVACY,
    brief: [
      { icon: 'user',   title: 'هاتفك مخفي',        text: 'الطلاب الآخرون لا يرون رقمك',       to: 'visibility' },
      { icon: 'file',   title: 'ملفاتكم لكم',       text: 'يحمّلها أعضاء الفريق ومشرفه فقط',   to: 'visibility' },
      { icon: 'shield', title: 'كلمة مرورك مشفّرة', text: 'لا تقرؤها حتى إدارة المنصة',        to: 'security' },
      { icon: 'check',  title: 'التصحيح حقك',       text: 'عدّل بياناتك أو اطلب حذفها',        to: 'rights' },
    ],
  },
  terms: {
    title: 'شروط الاستخدام', sub: 'القواعد التي تنظّم استخدام منصة مشاريع التخرج.', sections: TERMS,
    brief: [
      { icon: 'shield', title: 'حسابك مسؤوليتك',   text: 'وكل ما يحدث منه',                  to: 'accounts' },
      { icon: 'users',  title: 'فريق واحد',        text: 'لكل طالب في الفصل الدراسي',        to: 'teams' },
      { icon: 'file',   title: 'العمل عملكم',      text: 'مع الإشارة إلى أي مصدر خارجي',     to: 'submissions' },
      { icon: 'clock',  title: 'التأخير يُسجَّل',  text: 'ويُقبل فقط إذا سمحت المرحلة',      to: 'submissions' },
    ],
  },
}

/** رسم توضيحي: ما يراه طالب آخر من حسابك / وثيقة الشروط */
function Scene({ kind }: { kind: LegalKind }) {
  return (
    <div className="lg-scene" aria-hidden="true">
      {kind === 'privacy' ? (
        <div className="lg-paper">
          <span className="lg-paper-cap">ما يراه الطلاب الآخرون</span>
          <div className="lg-person"><i>س أ</i><b>سارة أحمد<small>هندسة البرمجيات، السنة الخامسة</small></b></div>
          <ul>
            <li>المهارات<em>React، تصميم</em></li>
            <li className="off">رقم الهاتف<em><Icon name="shield" size={13} />مخفي</em></li>
            <li className="off">كلمة المرور<em><Icon name="shield" size={13} />مشفّرة</em></li>
          </ul>
        </div>
      ) : (
        <div className="lg-paper">
          <span className="lg-paper-cap">اتفاق استخدام المنصة</span>
          {['بيانات تسجيل صحيحة', 'عمل الفريق ومصادره', 'احترام في الردود'].map(x => (
            <div key={x} className="lg-tick"><i><Icon name="check" size={12} strokeWidth={3} /></i>{x}</div>
          ))}
          <div className="lg-sign"><span>التوقيع</span><svg viewBox="0 0 120 34" width="120" height="34" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M112 20c-8-16-18-14-17-3s12 9 8-2-22-8-24 4-9 7-11 0-9-5-12 1-9 5-13 0-10-6-15 1-9 4-22 3" /></svg></div>
        </div>
      )}
    </div>
  )
}

/**
 * القسم الذي يقرؤه المستخدم الآن. خط القراءة ينزل مع التمرير حتى يأخذ كل قسم دوره، حتى الأقسام القصيرة آخر الصفحة.
 * القسم المختار من الفهرس يبقى محدداً إلى أن يمرّر المستخدم بنفسه.
 */
function useActiveSection(sections: Section[]) {
  const [active, setActive] = useState(sections[0].id)
  const picked = useRef(false)
  useEffect(() => {
    picked.current = false
    const update = () => {
      if (picked.current) return
      const max = document.documentElement.scrollHeight - window.innerHeight
      const line = 180 + (max > 0 ? window.scrollY / max : 0) * (window.innerHeight - 180)
      const passed = sections.filter(s => (document.getElementById(s.id)?.getBoundingClientRect().top ?? Infinity) < line)
      setActive((passed[passed.length - 1] ?? sections[0]).id)
    }
    const release = () => { picked.current = false }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    for (const e of ['wheel', 'touchmove', 'keydown', 'pointerdown']) window.addEventListener(e, release, { passive: true })
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      for (const e of ['wheel', 'touchmove', 'keydown', 'pointerdown']) window.removeEventListener(e, release)
    }
  }, [sections])
  const pick = (id: string) => { picked.current = true; setActive(id) }
  return [active, pick] as const
}

export function LegalPage({ kind }: { kind: LegalKind }) {
  const navigate = useNavigate()
  const { key, hash } = useLocation()
  const { title, sub, sections, brief } = CONTENT[kind]
  const other = kind === 'privacy' ? 'terms' : 'privacy'
  const [active, pick] = useActiveSection(sections)
  const toc = useRef<HTMLOListElement>(null)

  // رابط مباشر لقسم (‎/terms#teams) يفتح عنده، وإلا من أعلى الصفحة
  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1))
    if (target) { pick(target.id); target.scrollIntoView() }
    else window.scrollTo(0, 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind])

  // على الجوال الفهرس شريط أفقي: يبقى القسم الحالي ظاهراً فيه
  useEffect(() => {
    const list = toc.current
    const item = list?.querySelector<HTMLElement>('[aria-current]')
    if (!list || !item || list.scrollWidth <= list.clientWidth) return
    const [l, r] = [list.getBoundingClientRect(), item.getBoundingClientRect()]
    list.scrollBy({ left: r.left + r.width / 2 - (l.left + l.width / 2) })
  }, [active])

  const jump = (e: MouseEvent, id: string) => {
    e.preventDefault()
    pick(id)
    navigate(`#${id}`, { replace: true })
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const section = document.getElementById(id)
    section?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' })
    section?.focus({ preventScroll: true })
  }

  return (
    <div className="lg-shell">
      <header className="lg-topbar">
        {/* صفحة التسجيل تفتح الشروط في تبويب جديد: لا صفحة سابقة فيه */}
        <button type="button" className="lg-back" onClick={() => key === 'default' ? navigate('/') : navigate(-1)}>
          <Icon name="arrowL" size={15} />رجوع
        </button>
        <HeaderBrand />
      </header>

      <main className="lg-main">
        <div className="lg-hero">
          <div className="lg-hero-copy">
            <nav className="lg-switch" aria-label="الصفحات القانونية">
              {(['privacy', 'terms'] as const).map(k => (
                <Link key={k} to={`/${k}`} replace aria-current={k === kind ? 'page' : undefined}>{CONTENT[k].title}</Link>
              ))}
            </nav>
            <h1>{title}</h1>
            <p>{sub}</p>
            <span className="lg-updated"><Icon name="calendar" size={15} />آخر تحديث: {formatDate(LAST_UPDATED)}</span>
          </div>
          <Scene kind={kind} />
        </div>

        <section className="lg-brief" aria-label="باختصار">
          {brief.map(b => (
            <a key={b.title} href={`#${b.to}`} onClick={e => jump(e, b.to)}>
              <Icon name={b.icon} size={20} />
              <strong>{b.title}</strong>
              <span>{b.text}</span>
            </a>
          ))}
        </section>

        <div className="lg-layout">
          <nav className="lg-toc" aria-label="محتويات الصفحة">
            <h2>المحتويات</h2>
            <ol ref={toc}>
              {sections.map(s => (
                <li key={s.id}>
                  <a href={`#${s.id}`} onClick={e => jump(e, s.id)} aria-current={s.id === active ? 'location' : undefined}>{s.title}</a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="lg-article">
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} className="lg-section" tabIndex={-1} aria-labelledby={`${s.id}-t`}>
                <span className="lg-num" aria-hidden="true">{i + 1}</span>
                <div>
                  <h2 id={`${s.id}-t`}>{s.title}</h2>
                  {s.body}
                </div>
              </section>
            ))}
          </article>
        </div>

        <footer className="lg-foot">
          <div>
            <strong>عندك سؤال عن هذه الصفحة؟</strong>
            <p>تواصل مع إدارة المنصة في الجامعة.</p>
          </div>
          <Link to={`/${other}`} replace>اقرأ {CONTENT[other].title}<Icon name="arrowL" size={15} /></Link>
        </footer>
      </main>
    </div>
  )
}
