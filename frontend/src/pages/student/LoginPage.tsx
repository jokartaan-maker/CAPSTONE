import { Link } from 'react-router-dom'
import { authApi } from '../../api/auth'
import { useAuth } from '../../context/AuthContext'
import { LoginView } from '../../components/auth/AuthViews'

export function LoginPage() {
  const { setSession } = useAuth()
  return (
    <LoginView
      role="student"
      footer={<>ليس لديك حساب؟ <Link to="/student/register">إنشاء حساب طالب</Link></>}
      onLogin={async (email, password, remember) => {
        const res = await authApi.login({ email, password, remember })
        setSession(res.token, res.student)
      }}
    />
  )
}
