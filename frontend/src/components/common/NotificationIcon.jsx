import { getNotificationMeta } from './notificationMeta'

export function NotificationIcon({ type, className = '' }) {
    const { Icon, tone } = getNotificationMeta(type)

    return (
        <span className={`s5-notif-icon tone-${tone} ${className}`.trim()} aria-hidden="true">
            <Icon />
        </span>
    )
}
