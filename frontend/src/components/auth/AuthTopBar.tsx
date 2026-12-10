/*
  AuthTopBar: the white top bar of the login and register pages, with the same look as
  the landing page's bar. AppRoutes shows it instead of the old Header while the visitor
  is logged out. The logo goes to the landing page; "Log in" and "Sign up" switch
  between the two pages (the current one is marked as the current page).
*/
import { Link, NavLink } from 'react-router-dom'
import logo from '../../assets/landing/blockcad-logo.png'
import './AuthTopBar.css'

export default function AuthTopBar() {
  return (
    <header className='auth-topbar'>
      <Link to='/' className='auth-topbar-logo-link'>
        <img src={logo} alt='BlockCAD' className='auth-topbar-logo' />
      </Link>
      <nav className='auth-topbar-nav' aria-label='Main'>
        <NavLink to='/login' className='auth-topbar-link'>
          Log in
        </NavLink>
        <NavLink to='/register' className='auth-topbar-signup'>
          Sign up
        </NavLink>
      </nav>
    </header>
  )
}