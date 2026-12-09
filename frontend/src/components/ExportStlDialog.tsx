/*
  this ExportStlDialog will ask for a file name, 
  then downloads the design as an STL file.
  Note: The name starts as the project name and can be "edited".
  If the export fails, 
  the problem will show inside the dialog and the dialog will stays open.
*/

import { useForm } from "react-hook-form";
import { useDesignStore } from "../hooks/useDesignStore";
import { createStlBlob, downloadBlob, toStlFileName } from "../utils/exportStl";
import FormField from "./FormField";
import './Dialog.css'

interface ExportStlFormValues {
    name: string
}

interface ExportStlDialogProps { onClose: () => void }

export default function ExportStlDialog({ onClose }: ExportStlDialogProps) {
    const project = useDesignStore((state) => state.project)
    const blocks = useDesignStore((state) => state.blocks)
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors },
    } = useForm<ExportStlFormValues>({ defaultValues: { name: project?.name ?? '' } })

    function submitExport({ name }: ExportStlFormValues) {
        try {
            downloadBlob(createStlBlob(blocks), toStlFileName(name))
            onClose()
        } catch {
            setError('root.serverError', {
                message: 'Could not make your STL file. Your design is still here; please try again.',
            })
        }
    }

    return (
        <div
            className='dialog-backdrop'
            onKeyDown={(event) => {
                if (event.key === 'Escape') onClose()
            }}
        >
            <div className='dialog' role='dialog' aria-modal='true' aria-labelledby='export-dialog-title'>
                <h2 id='export-dialog-title'>Export STL</h2>
                <form onSubmit={handleSubmit(submitExport)} noValidate>
                    <FormField
                        id='export-file-name'
                        label='File name'
                        autoComplete='off'
                        autoFocus
                        error={errors.name}
                        registration={register('name', {
                            maxLength: { value: 100, message: 'File name must be at max 100 characters.' },
                        })}
                    />

                    {errors.root?.serverError && (
                        <p role='alert' className='form-error'>
                            {errors.root.serverError.message}
                        </p>
                    )}

                    <div className='dialog-actions'>
                        <button type='button' className='dialog-btn dialog-btn--secondary' onClick={onClose}>
                            Cancel
                        </button>
                        <button type='submit' className='dialog-btn dialog-btn--primary'>
                            {errors.root?.serverError ? 'Try again' : 'Export'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}