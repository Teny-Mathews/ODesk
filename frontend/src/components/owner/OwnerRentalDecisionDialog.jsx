import { useEffect, useRef } from 'react'
import './OwnerRentalDecisionDialog.css'

function OwnerRentalDecisionDialog({
    open,
    action,
    tenantName,
    officeLabel,
    error = '',
    submitting = false,
    onCancel,
    onConfirm,
}) {
    const confirmRef = useRef(null)
    const isApprove = action === 'approve'

    useEffect(() => {
        if (!open) return undefined

        confirmRef.current?.focus()

        function handleKeyDown(event) {
            if (event.key === 'Escape' && !submitting) {
                onCancel()
            }
        }

        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [open, submitting, onCancel])

    if (!open) return null

    return (
        <div
            className="owner-rental-dialog-backdrop"
            role="presentation"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !submitting) {
                    onCancel()
                }
            }}
        >
            <div
                className="owner-rental-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="owner-rental-dialog-title"
            >
                <h2 id="owner-rental-dialog-title">
                    {isApprove ? 'Approve rental request?' : 'Reject rental request?'}
                </h2>

                <p>
                    {isApprove
                        ? `Approve ${tenantName}'s request for ${officeLabel}? The tenant will be notified that the rental was approved.`
                        : `Reject ${tenantName}'s request for ${officeLabel}? The tenant will be notified that the request was rejected.`}
                </p>

                {isApprove && (
                    <p className="owner-rental-dialog-note">
                        Any other pending requests for this office will be rejected automatically.
                    </p>
                )}

                {error && (
                    <div className="owner-rental-dialog-error" role="alert">
                        {error}
                    </div>
                )}

                <div className="owner-rental-dialog-actions">
                    <button
                        type="button"
                        className="owner-rental-dialog-secondary"
                        onClick={onCancel}
                        disabled={submitting}
                    >
                        Cancel
                    </button>

                    <button
                        ref={confirmRef}
                        type="button"
                        className={
                            isApprove
                                ? 'owner-rental-dialog-confirm'
                                : 'owner-rental-dialog-danger'
                        }
                        onClick={onConfirm}
                        disabled={submitting}
                    >
                        {submitting
                            ? (isApprove ? 'Approving…' : 'Rejecting…')
                            : (isApprove ? 'Approve request' : 'Reject request')}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default OwnerRentalDecisionDialog
