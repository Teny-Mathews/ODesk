import NotificationCenter from '../../components/common/NotificationCenter'

const TENANT_NOTIFICATION_LINKS = {
    rental: { to: '/tenant/my-rentals', label: 'View my rentals' },
    payment: { to: '/tenant/payments', label: 'View payments' },
    maintenance: { to: '/tenant/maintenance', label: 'View maintenance requests' },
    review: { to: '/tenant/reviews', label: 'View my reviews' },
}

function TenantNotifications() {
    return (
        <NotificationCenter
            eyebrow="Tenant workspace"
            subtitle="Stay updated on your rentals, payments, maintenance requests and reviews."
            quickLinks={TENANT_NOTIFICATION_LINKS}
        />
    )
}

export default TenantNotifications
