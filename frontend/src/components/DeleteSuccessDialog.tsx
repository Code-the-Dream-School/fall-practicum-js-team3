import './Dialog.css'

interface DeleteSuccessDialogProps {
  onClose: () => void
}

export default function DeleteSuccessDialog({
  onClose,
}: DeleteSuccessDialogProps) {
  return (
    <div className='dialog-backdrop'>
      <div
        className='dialog dialog--confirmation'
        role='dialog'
        aria-modal='true'
        aria-labelledby='delete-success-title'
      >
        <h2 id='delete-success-title'>
          Project deleted successfully!
        </h2>

        <div className='dialog-actions'>
          <button
            type='button'
            className='dialog-btn dialog-btn--primary'
            onClick={onClose}
            autoFocus
          >
            OK
          </button>
        </div>
      </div>
    </div>
  )
}