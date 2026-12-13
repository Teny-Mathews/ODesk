import { Outlet, useNavigate, useOutletContext } from 'react-router-dom'
import { logoutFromApi } from '../services/api'
import { clearRentedOfficeDetailsCache } from '../services/rentedOfficeDetails'
import DashboardShell from './DashboardShell'
import {
    BuildingNavIcon,
    DashboardGridIcon,
    MaintenanceWrenchIcon,
    NotificationBellIcon,
    PaymentCardIcon,
    ProfileUserIcon,
    RentalsDocIcon,
    ReviewStarIcon,
} from '../components/common/DashboardIcons'
import './TenantLayout.css'

const TENANT_WORKSPACE_ITEMS = [
    { to: '/tenant', end: true, label: 'Dashboard', icon: DashboardGridIcon },
    { to: '/tenant/browse-buildings', label: 'Browse Buildings & Offices', icon: BuildingNavIcon },
    { to: '/tenant/my-rentals', label: 'My Rentals', icon: RentalsDocIcon },
    { to: '/tenant/payments', label: 'Payments', icon: PaymentCardIcon },
    { to: '/tenant/reviews', label: 'My Reviews', icon: ReviewStarIcon },
    { to: '/tenant/maintenance', label: 'Maintenance', icon: MaintenanceWrenchIcon },
    { to: '/tenant/notifications', label: 'Notifications', icon: NotificationBellIcon },
]

const TENANT_ACCOUNT_ITEMS = [
    { to: '/tenant/profile', label: 'Profile', icon: ProfileUserIcon },
]

function TenantLayout() {
    const navigate = useNavigate()
    const user = useOutletContext()

    const displayName = user
        ? `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Tenant'
        : 'Loading...'

    const avatarLetter = user?.first_name
        ? user.first_name.charAt(0).toUpperCase()
        : 'T'

    async function handleLogout() {
        try {
            await logoutFromApi()
        } catch (error) {
            console.error('Logout API error:', error)
        } finally {
            localStorage.removeItem('access_token')
            localStorage.removeItem('refresh_token')
            clearRentedOfficeDetailsCache()
            navigate('/signin')
        }
    }

    return (
        <DashboardShell
            portalLabel="Tenant Workspace"
            displayName={displayName}
            subtitle={user?.email || 'Loading email...'}
            avatarLetter={avatarLetter}
            profilePath="/tenant/profile"
            workspaceItems={TENANT_WORKSPACE_ITEMS}
            accountItems={TENANT_ACCOUNT_ITEMS}
            onLogout={handleLogout}
        >
            <Outlet context={user} />
        </DashboardShell>
    )
}

export default TenantLayout
