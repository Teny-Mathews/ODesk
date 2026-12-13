import NotificationCenter from '../../components/common/NotificationCenter'

const OWNER_NOTIFICATION_LINKS = {
    rental: { to: '/owner/rentals', label: 'View rentals' },
    payment: { to: '/owner/payments', label: 'View payments' },
    maintenance: { to: '/owner/maintenance', label: 'View maintenance requests' },
    review: { to: '/owner/reviews', label: 'View tenant reviews' },
}

function OwnerNotifications() {
    return (
        <NotificationCenter
            eyebrow="Owner workspace"
            subtitle="Stay updated on your properties, rentals, payments and tenant reviews."
            quickLinks={OWNER_NOTIFICATION_LINKS}
        />
    )
}

export default OwnerNotifications
