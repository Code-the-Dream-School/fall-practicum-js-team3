/* Shared signed-in and public page navigation. */
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../hooks/useAuthStore'
import logo from '../assets/landing/blockcad-logo.png'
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
            <span className='app-header-greeting'>Hello, {user.name}</span>
            <button type='button' onClick={handleLogout}>
              Log out
            </button>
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
          <button
            type='button'
            className='app-header-menu-button'
            aria-label='Open account menu'
            aria-expanded={isMenuOpen}
            aria-controls='app-account-menu'
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            <span aria-hidden='true' />
            <span aria-hidden='true' />
            <span aria-hidden='true' />
          </button>
          {isMenuOpen && (
            <nav className='app-account-menu' id='app-account-menu' aria-label='Account'>
              <span className='app-account-menu-greeting'>Hello, {user.name}</span>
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
