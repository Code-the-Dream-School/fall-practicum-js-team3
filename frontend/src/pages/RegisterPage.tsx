/*
  RegisterPage: the screen at the /register address.
  It only arranges the heading, the registration form and a link to the login page.
  All the form logic lives in RegisterForm.tsx. 
*/
import { Link } from 'react-router-dom';
import RegisterForm from '../components/auth/RegisterForm';
import './AuthPage.css'
import LandingArt from '../components/landing/LandingArt';
import LandingScatter from '../components/landing/LandingScatter';

export default function RegisterPage() {
  return (
    <main className='auth-page'>
    <LandingScatter fill small />
      <div className='auth-layout'>
        <div className='auth-card'>
          <h1>Create account</h1>
          <RegisterForm />
          <p>
            Already have an account? <Link to='/login'>Sign in</Link>
          </p>
        </div>
        <div className='auth-art auth-art-robot'>
          <LandingArt part='robot' />
          <p className='auth-motto'>Create. Play. Build.</p>
        </div>
      </div>
    </main>
  );
}