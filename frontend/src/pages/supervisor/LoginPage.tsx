import { Link } from 'react-router-dom'
import { supAuthApi } from '../../api/supervisor/auth'
import { useSupervisorAuth } from '../../context/SupervisorAuthContext'
import { LoginView } from '../../components/auth/AuthViews'

export function SupervisorLoginPage() {
  const { setSession } = useSupervisorAuth()
  return (
    <LoginView
      role="supervisor"
      idPrefix="sup-"
      footer={<>ليس لديك حساب؟ <Link to="/supervisor/register">إنشاء حساب مشرف</Link></>}
      onLogin={async (email, password, remember) => {
        const res = await supAuthApi.login({ email, password, remember })
        setSession(res.token, res.supervisor)
      }}
    />
  )
}
