import { Link } from 'react-router-dom'
import {
    ArrowRightIcon,
    CheckCircleIcon,
    ClockIcon,
} from './DashboardIcons'
import { getNotificationMeta } from './notificationMeta'
import { NotificationIcon } from './NotificationIcon'
import { formatDateTime } from '../../utils/format'

function NotificationCard({
    notification,
    expanded = false,
    onToggle,
    onMarkRead,
    marking = false,
    quickLink,
}) {
    const isRead = Boolean(notification.is_read)
    const meta = getNotificationMeta(notification.notification_type)

    return (
        <article
            id={`notification-${notification.id}`}
            className={`s5-notification ${isRead ? 'is-read' : 'is-unread'} ${expanded ? 'is-expanded' : ''}`}
        >
            <div className="s5-notification-row">
                <NotificationIcon type={notification.notification_type} />

                <button
                    type="button"
                    className="s5-notification-main"
                    onClick={() => onToggle?.(notification)}
                    aria-expanded={expanded}
                >
                    <span className="s5-notification-top">
                        <span className="s5-notification-title">
                            {notification.title || 'Notification'}
                        </span>
                        <span className="s5-chip">{meta.label}</span>
                        {!isRead && <span className="s5-dot" aria-label="Unread" />}
                    </span>

                    <span className="s5-notification-message">
                        {notification.message || 'No message content available.'}
                    </span>

                    <span className="s5-notification-meta">
                        <ClockIcon className="s5-inline-icon" />
                        {formatDateTime(notification.created_at)}
                    </span>
                </button>

                <div className="s5-notification-side">
                    {!isRead && onMarkRead && (
                        <button
                            type="button"
                            className="s5-icon-btn"
                            onClick={() => onMarkRead(notification.id)}
                            disabled={marking}
                            title="Mark as read"
                            aria-label="Mark as read"
                        >
                            <CheckCircleIcon />
                        </button>
                    )}

                    <button
                        type="button"
                        className={`s5-expand-btn ${expanded ? 'is-open' : ''}`}
                        onClick={() => onToggle?.(notification)}
                        aria-expanded={expanded}
                        aria-label={expanded ? 'Hide notification details' : 'Show notification details'}
                    >
                        <ArrowRightIcon />
                    </button>
                </div>
            </div>

            {expanded && (
                <div className="s5-notification-detail">
                    <dl className="s5-detail-grid">
                        <div>
                            <dt>Notification ID</dt>
                            <dd>#{notification.id}</dd>
                        </div>
                        <div>
                            <dt>Type</dt>
                            <dd>{meta.label}</dd>
                        </div>
                        <div>
                            <dt>Received</dt>
                            <dd>{formatDateTime(notification.created_at)}</dd>
                        </div>
                        <div>
                            <dt>Status</dt>
                            <dd>{isRead ? 'Read' : 'Unread'}</dd>
                        </div>
                    </dl>

                    <div className="s5-notification-actions">
                        {quickLink && (
                            <Link className="s5-btn s5-btn-secondary" to={quickLink.to}>
                                {quickLink.label}
                                <ArrowRightIcon />
                            </Link>
                        )}

                        {!isRead && onMarkRead && (
                            <button
                                type="button"
                                className="s5-btn s5-btn-primary"
                                onClick={() => onMarkRead(notification.id)}
                                disabled={marking}
                            >
                                {marking ? 'Marking…' : 'Mark as read'}
                            </button>
                        )}
                    </div>
                </div>
            )}
        </article>
    )
}

export default NotificationCard
