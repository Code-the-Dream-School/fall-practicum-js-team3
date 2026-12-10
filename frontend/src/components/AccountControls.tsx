import getInitials from '../utils/getInitials'
import './AccountControls.css'

interface AccountControlsProps {
  name: string
  onLogout: () => void
}

export default function AccountControls({ name, onLogout }: AccountControlsProps) {
  return (
    <div className='account-controls'>
      <span
        className='account-avatar'
        title={name}
        aria-label={`Signed in as ${name}`}
        role='img'
      >
        {getInitials(name)}
      </span>
      <button
        type='button'
        className='account-logout-button'
        onClick={onLogout}
      >
        Log out
      </button>
    </div>
  )
}
