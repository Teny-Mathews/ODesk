import {
    KeyLeaseIcon,
    MaintenanceWrenchIcon,
    NotificationBellIcon,
    PaymentCardIcon,
    ReviewStarIcon,
} from './DashboardIcons'

const TYPE_META = {
    rental: { Icon: KeyLeaseIcon, tone: 'rental', label: 'Rental' },
    payment: { Icon: PaymentCardIcon, tone: 'payment', label: 'Payment' },
    maintenance: { Icon: MaintenanceWrenchIcon, tone: 'maintenance', label: 'Maintenance' },
    review: { Icon: ReviewStarIcon, tone: 'review', label: 'Review' },
    system: { Icon: NotificationBellIcon, tone: 'system', label: 'System' },
}

export function getNotificationMeta(type) {
    const key = String(type || 'system').toLowerCase()

    return TYPE_META[key] || {
        Icon: NotificationBellIcon,
        tone: 'system',
        label: key.charAt(0).toUpperCase() + key.slice(1),
    }
}
