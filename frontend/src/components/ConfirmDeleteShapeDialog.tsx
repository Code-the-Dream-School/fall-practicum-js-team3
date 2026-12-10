/*
  ConfirmDeleteShapeDialog: asks "Delete this shape?" before a shape is removed.

  - Cancel (or the Escape key) keeps the shape.
  - Delete shape removes it.
  Cancel gets the focus first, so pressing Enter by accident does not delete anything.
*/
import { useEffect } from 'react'
import './Dialog.css'

interface ConfirmDeleteShapeDialogProps {
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmDeleteShapeDialog({ onConfirm, onCancel }: ConfirmDeleteShapeDialogProps) {
  // Listen on the whole window, so Escape still works after a click outside the dialogue.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onCancel])

  return (
    <div
      className='dialog-backdrop'
      onContextMenu={(event) => event.preventDefault()}
    >
      <div
        className='dialog dialog--confirmation'
        role='dialog'
        aria-modal='true'
        aria-labelledby='delete-shape-title'
      >
        <h2 id='delete-shape-title'>Delete this shape?</h2>

        <p>The shape will be removed from your design.</p>

        <div className='dialog-actions'>
          <button
            type='button'
            className='dialog-btn dialog-btn--secondary'
            onClick={onCancel}
            autoFocus
          >
            Cancel
          </button>

          <button
            type='button'
            className='dialog-btn dialog-btn--danger'
            onClick={onConfirm}
          >
            Delete shape
          </button>
        </div>
      </div>
    </div>
  )
}