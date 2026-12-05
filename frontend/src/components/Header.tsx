/* Shared signed-in and public page navigation. */
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../hooks/useAuthStore'
import logo from '../assets/landing/blockcad-logo.png'
import AccountControls from './AccountControls'
import './Header.css'

export default function Header() {
  const navigate = useNavigate()
  const location = useLocation()
  const user = useAuthStore((state) => state.user)
  const isLoading = useAuthStore((state) => state.isLoading)
  const sessionError = useAuthStore((state) => state.sessionError)
  const loadUser = useAuthStore((state) => state.loadUser)
  const logout = useAuthStore((state) => state.logout)
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  async function handleLogout() {
    setIsMenuOpen(false)
    await logout()
    navigate('/')
  }

  const isProjectsPage = location.pathname === '/projects'

  return (
    <header className={`app-header${user ? ' app-header-authenticated' : ''}`}>
      <Link to='/' className='app-header-logo-link' aria-label='BlockCAD home'>
        <img src={logo} alt='BlockCAD' className='app-header-logo' />
      </Link>

      <nav className='app-header-nav' aria-label='Main'>
        {user ? (
          <>
            <Link to='/projects' aria-current={isProjectsPage ? 'page' : undefined}>
              My Projects
            </Link>
          </>
        ) : (
          !isLoading && (
            sessionError ? (
              <>
                <span role='alert' className='app-header-error'>{sessionError}</span>
                <button type='button' onClick={() => loadUser()}>
                  Try again
                </button>
              </>
            ) : (
              <>
                <Link to='/login' aria-current={location.pathname === '/login' ? 'page' : undefined}>
                  Log in
                </Link>
                <Link className='app-header-signup' to='/register'>
                  Sign up
                </Link>
              </>
            )
          )
        )}
      </nav>

      {user && (
        <>
          <AccountControls name={user.name} onLogout={handleLogout} />
          <button
            type='button'
            className='app-header-menu-button'
            aria-label='Open navigation menu'
            aria-expanded={isMenuOpen}
            aria-controls='app-main-menu'
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            <span aria-hidden='true' />
            <span aria-hidden='true' />
            <span aria-hidden='true' />
          </button>
          {isMenuOpen && (
            <nav className='app-account-menu' id='app-main-menu' aria-label='Main'>
              <Link
                to='/projects'
                aria-current={isProjectsPage ? 'page' : undefined}
                onClick={() => setIsMenuOpen(false)}
              >
                My Projects
              </Link>
              <button type='button' onClick={handleLogout}>Log out</button>
            </nav>
          )}
        </>
      )}
    </header>
  )
}
