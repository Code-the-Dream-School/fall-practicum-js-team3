import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../hooks/useAuthStore';
import logo from '../../assets/landing/blockcad-logo.png';
import './EditorHeader.css';

// Generate initials from the user's first and last name.
function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) return '?';

  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }

  return (
    words[0][0] + words[words.length - 1][0]
  ).toUpperCase();
}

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

      {user && (
        <div className="editor-user-controls">
          <span
            className="editor-user-avatar"
            title={user.name}
            aria-label={`Signed in as ${user.name}`}
            role="img"
          >
            {getInitials(user.name)}
          </span>

          <button
            type="button"
            className="editor-logout-btn"
            onClick={handleLogout}
          >
            Log out
          </button>
        </div>
      )}
    </header>
  );
}