import { Link } from 'react-router-dom';
import './Topbar.css';

interface TopbarProps {
  onSave: () => void;
  canSave: boolean;
  onLoad: () => void;
  canLoad: boolean;
  saveStatus: string;
  projectName: string;
  onExport: ()=> void;//
  canExport: boolean;//
}

function Topbar({ onSave, canSave, onLoad, canLoad,onExport, canExport, saveStatus, projectName }: TopbarProps) {

  return (
    <header className="cad-header">
      <div className="header-left-zone">
        <Link to="/projects" className="my-projects-link">
          My Projects
        </Link>

        <div className="header-vertical-divider"></div>

        <div className="project-meta">
          <h1 className="project-title">{projectName}</h1>
        </div>
      </div>

        <div className="header-center-zone">
          <div className="header-actions">
            {canSave && (
              <button
                className="action-btn save-btn"
                type="button"
                aria-label="Save project"
                onClick={onSave}
              >
                Save
              </button>
            )}
            {canLoad && (
              <button
                className="action-btn load-btn"
                type="button"
                aria-label="Load project"
                onClick={onLoad}
              >
                Load
              </button>
            )}
          </div>
          <p
            className={`save-status${saveStatus ? ' is-visible' : ''}${saveStatus === 'Unsaved changes' ? ' is-unsaved' : ''}`}
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {saveStatus === 'All changes saved' && (
              <span aria-hidden="true">✓ </span>
            )}
            {saveStatus}
          </p>
        </div>

      <div className="header-right-zone">
        <button className="action-btn export-stl-btn"
          type="button"
          aria-label="Export STL"
          onClick={onExport}
          disabled={!canExport}>
          Export STL</button>
      </div>
    </header>
  );
}

export default Topbar;
