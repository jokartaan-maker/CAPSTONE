import { Link, useNavigate } from 'react-router-dom'
import { CapstoneLogotype } from '../components/ui/CapstoneLogotype'
import { ThemeToggle } from '../components/ui/ThemeToggle'
import './NotFoundPage.css'

export function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div className="nf-shell">

      {/* Background blobs */}
      <div className="nf-blob nf-blob-1" />
      <div className="nf-blob nf-blob-2" />

      {/* Logo */}
      <div className="nf-logo">
        <CapstoneLogotype variant="white" height={38} />
        <ThemeToggle tone="glass" />
      </div>

      {/* Content */}
      <div className="nf-content">

        {/* 404 */}
        <div className="nf-code" aria-hidden="true">404</div>

        {/* Icon */}
        <div className="nf-icon">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.5"
            strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
        </div>

        <h1 className="nf-title">الصفحة غير موجودة</h1>
        <p className="nf-sub">
          الرابط الذي وصلت إليه غير موجود أو تم نقله.
          <br />تأكد من صحة الرابط أو عد للصفحة الرئيسية.
        </p>

        {/* Actions */}
        <div className="nf-actions">
          <button className="nf-btn-back" onClick={() => navigate(-1)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.2"
              strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 5l-7 7 7 7"/>
            </svg>
            العودة للصفحة السابقة
          </button>
          <Link to="/" className="nf-btn-home">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.2"
              strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
            الصفحة الرئيسية
          </Link>
        </div>

      </div>

      {/* Footer */}
      <div className="nf-footer">
        © 2026 Capstone — منصة إدارة مشاريع التخرج
      </div>

    </div>
  )
}
