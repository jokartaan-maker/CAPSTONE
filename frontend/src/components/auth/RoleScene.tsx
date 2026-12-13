import { Icon } from '../ui/icons'
import type { RoleKey } from './roles'
import './RoleScene.css'

/* مشهد توضيحي صغير من عمل كل دور. زخرفي فقط، لذلك مخفي عن قارئ الشاشة. */

const Student = () => (
  <>
    <div className="sc-card sc-main">
      <div className="sc-row">
        <b>فريق المشروع</b>
        <span className="sc-avatars"><i>أ</i><i>س</i><i>م</i><i className="add">+</i></span>
      </div>
      <ul className="sc-tasks">
        <li className="done"><span><Icon name="check" size={10} strokeWidth={3.5} /></span>تحليل المتطلبات</li>
        <li className="done"><span><Icon name="check" size={10} strokeWidth={3.5} /></span>تصميم قاعدة البيانات</li>
        <li><span />بناء الواجهات</li>
      </ul>
      <div className="sc-bar"><span style={{ width: '66%' }} /></div>
    </div>
    <div className="sc-card sc-float"><Icon name="clock" size={15} /><span>التسليم القادم<b>بعد 5 أيام</b></span></div>
  </>
)

const Supervisor = () => (
  <>
    <div className="sc-card sc-main">
      <div className="sc-row">
        <span className="sc-file"><Icon name="file" size={17} /></span>
        <span className="sc-grow"><b>التقرير المرحلي</b><small>النسخة الثانية</small></span>
      </div>
      <div className="sc-grade">
        <svg viewBox="0 0 64 64" width="64" height="64">
          <circle cx="32" cy="32" r="27" className="track" />
          <circle cx="32" cy="32" r="27" className="fill" pathLength={100} strokeDasharray="90 100" transform="rotate(-90 32 32)" />
          <text x="32" y="38" textAnchor="middle">27</text>
        </svg>
        <span><small>الدرجة</small><b>27 من 30</b></span>
      </div>
      <div className="sc-btns"><span className="on">اعتماد</span><span>طلب تعديل</span></div>
    </div>
    <div className="sc-card sc-float"><Icon name="message" size={15} /><span>ملاحظة للفريق<b>وضّحوا مخطط البيانات</b></span></div>
  </>
)

const Committee = () => (
  <>
    <div className="sc-card sc-main">
      <small>مقترح مشروع</small>
      <b>نظام حجز المختبرات</b>
      <div className="sc-lines"><span /><span /><span /></div>
      <div className="sc-row sc-votes">
        <small>أصوات اللجنة</small>
        <span className="sc-vote">
          <i><Icon name="check" size={12} strokeWidth={3} /></i>
          <i><Icon name="check" size={12} strokeWidth={3} /></i>
          <i><Icon name="check" size={12} strokeWidth={3} /></i>
          <i className="wait" />
        </span>
      </div>
    </div>
    <div className="sc-stamp"><Icon name="check" size={15} strokeWidth={3} />معتمد</div>
  </>
)

const MARKED: Record<number, string> = { 4: 'on', 11: 'soft', 12: 'soft', 13: 'soft', 19: 'on', 25: 'ring' }
const Admin = () => (
  <>
    <div className="sc-card sc-main">
      <div className="sc-row"><b>مواعيد الفصل</b><Icon name="calendar" size={15} /></div>
      <div className="sc-cal">
        {Array.from({ length: 28 }, (_, i) => <i key={i} className={MARKED[i + 1]}>{i + 1}</i>)}
      </div>
    </div>
    <div className="sc-card sc-float"><Icon name="users" size={15} /><span>حساب مشرف جديد<b>تم التفعيل</b></span></div>
  </>
)

const SCENES = { student: Student, supervisor: Supervisor, committee: Committee, admin: Admin }

export function RoleScene({ role }: { role: RoleKey }) {
  const Scene = SCENES[role]
  return <div className="scene" aria-hidden="true"><Scene /></div>
}
