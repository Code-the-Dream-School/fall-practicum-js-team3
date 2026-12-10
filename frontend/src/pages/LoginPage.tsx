/*
  LoginPage: the screen at the /login address.
  It arranges the heading, the sign-in form and a link to the registration page.
  The form itself (fields, checks, sending the data) is in LoginForm.tsx.
  After a successful registration the user arrives here with a short notice.
*/
import { Link, useLocation } from 'react-router-dom'
import { useAuthStore } from '../hooks/useAuthStore'
import LoginForm from '../components/auth/LoginForm'
import './AuthPage.css'
import LandingArt from '../components/landing/LandingArt'
import LandingScatter from '../components/landing/LandingScatter'

export default function LoginPage() {
  const location = useLocation()
  const from = location.state?.from
  const preserveUnsavedDesign = Boolean(location.state?.preserveUnsavedDesign)
  const sessionExpired = useAuthStore((state) => state.sessionExpired)
  // RegisterForm sends { registered: true } when it moves the user here
  const justRegistered = Boolean(location.state?.registered)

  return (
    <main className='auth-page'>
      <LandingScatter fill small />

      <div className='auth-layout'>
        <div className='auth-card'>
          <h1>Welcome back</h1>

          {justRegistered && (
            <p role='status'>Account created. Please sign in.</p>
          )}

          {sessionExpired && (
            <p role='status'>Your session has expired. Please sign in again.</p>
          )}

          <LoginForm
            from={from}
            preserveUnsavedDesign={preserveUnsavedDesign}
          />

          <p>
            New here? <Link to='/register'>Create account</Link>
          </p>
        </div>

        <div className='auth-art auth-art-cat'>
          <LandingArt part='cat' />
          <p className='auth-motto'>Good to see you again!</p>
        </div>
      </div>
    </main>
  )
}
