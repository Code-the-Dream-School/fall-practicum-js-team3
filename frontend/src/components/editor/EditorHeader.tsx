import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../hooks/useAuthStore';
import logo from '../../assets/landing/blockcad-logo.png';
import AccountControls from '../AccountControls';
import './EditorHeader.css';

export default function EditorHeader() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <header className="editor-header">
      <Link to="/projects" className="editor-logo-link">
        <img
          src={logo}
          alt="BlockCAD"
          className="editor-logo"
        />
      </Link>

      {user && <AccountControls name={user.name} onLogout={handleLogout} />}
    </header>
  );
}