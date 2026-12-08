import { useEffect, useRef } from 'react'
import './Dialog.css'

type DeleteProjectDialogProps = {
  projectName: string
  onCancel: () => void
  onConfirm: () => void
  isDeleting: boolean
  errorMessage: string
}

export default function DeleteProjectDialog({
  projectName,
  onCancel,
  onConfirm,
  isDeleting,
  errorMessage,
}: DeleteProjectDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)

  // Close the dialog with Escape unless deletion is in progress.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isDeleting) {
        event.preventDefault()
        onCancel()
      }

      if (event.key !== 'Tab') return

      const buttons = dialogRef.current?.querySelectorAll<HTMLButtonElement>(
        'button:not(:disabled)'
      )

      if (!buttons?.length) {
        event.preventDefault()
        return
      }

      const firstButton = buttons[0]
      const lastButton = buttons[buttons.length - 1]

      if (event.shiftKey && document.activeElement === firstButton) {
        event.preventDefault()
        lastButton.focus()
      } else if (!event.shiftKey && document.activeElement === lastButton) {
        event.preventDefault()
        firstButton.focus()
      } else if (!dialogRef.current?.contains(document.activeElement)) {
        event.preventDefault()
        firstButton.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onCancel, isDeleting])

  return (
    <div className="dialog-backdrop">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
        className="dialog dialog--confirmation"
        tabIndex={-1}
      >
        <h2 id="delete-dialog-title">
          Delete project?
        </h2>

        <p className="dialog-project-name">
          "{projectName}"
        </p>

        <p id="delete-dialog-description">
          This will permanently delete this project and all its data. This cannot be undone.
        </p>

        {errorMessage && (
          <p role="alert" className="dialog-error">
            {errorMessage}
          </p>
        )}

        <div className="dialog-actions">
          <button
            type="button"
            className="dialog-btn dialog-btn--secondary"
            onClick={onCancel}
            disabled={isDeleting}
            autoFocus
          >
            Cancel
          </button>

          <button
            type="button"
            className="dialog-btn dialog-btn--danger"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}