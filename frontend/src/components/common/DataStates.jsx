import { CloseIcon, InfoIcon, NotificationBellIcon } from './DashboardIcons'

export function LoadingState({ label = 'Loading…' }) {
    return (
        <div className="s5-state" role="status" aria-live="polite">
            <span className="spinner-border" aria-hidden="true" />
            <p>{label}</p>
        </div>
    )
}

export function ErrorState({
    title = 'Something went wrong',
    message,
    onRetry,
    retryLabel = 'Try again',
}) {
    return (
        <div className="s5-state s5-state-error" role="alert">
            <span className="s5-state-icon">
                <CloseIcon />
            </span>
            <h3>{title}</h3>
            {message && <p>{message}</p>}
            {onRetry && (
                <button type="button" className="s5-btn s5-btn-primary" onClick={onRetry}>
                    {retryLabel}
                </button>
            )}
        </div>
    )
}

export function EmptyState({
    icon: Icon = NotificationBellIcon,
    title = 'Nothing here yet',
    message,
    action,
}) {
    return (
        <div className="s5-state">
            <span className="s5-state-icon">
                <Icon />
            </span>
            <h3>{title}</h3>
            {message && <p>{message}</p>}
            {action}
        </div>
    )
}

export function InfoNote({ children }) {
    return (
        <div className="s5-alert">
            <InfoIcon />
            <span>{children}</span>
        </div>
    )
}
