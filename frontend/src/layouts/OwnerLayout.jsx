import { Outlet, useNavigate, useOutletContext } from 'react-router-dom'
import { logoutFromApi } from '../services/api'
import DashboardShell from './DashboardShell'
import {
    BuildingNavIcon,
    DashboardGridIcon,
    MaintenanceWrenchIcon,
    NotificationBellIcon,
    OfficeDoorIcon,
    PaymentCardIcon,
    ProfileUserIcon,
    RentalsDocIcon,
    ReviewStarIcon,
} from '../components/common/DashboardIcons'
import './OwnerLayout.css'

const OWNER_WORKSPACE_ITEMS = [
    { to: '/owner/dashboard', label: 'Dashboard', icon: DashboardGridIcon },
    {
        to: '/owner/buildings',
        label: 'My Buildings',
        icon: BuildingNavIcon,
        isActive: (pathname) =>
            pathname.startsWith('/owner/buildings') && !pathname.includes('/offices/'),
    },
    {
        to: '/owner/offices',
        label: 'My Offices',
        icon: OfficeDoorIcon,
        isActive: (pathname) =>
            pathname === '/owner/offices' || pathname.includes('/offices/'),
    },
    { to: '/owner/rentals', label: 'Rentals', icon: RentalsDocIcon },
    { to: '/owner/payments', label: 'Payments', icon: PaymentCardIcon },
    { to: '/owner/reviews', label: 'Reviews', icon: ReviewStarIcon },
    { to: '/owner/maintenance', label: 'Maintenance', icon: MaintenanceWrenchIcon },
    { to: '/owner/notifications', label: 'Notifications', icon: NotificationBellIcon },
]

const OWNER_ACCOUNT_ITEMS = [
    { to: '/owner/profile', label: 'Profile', icon: ProfileUserIcon },
]

function OwnerLayout() {
    const navigate = useNavigate()
    const user = useOutletContext()

    const fullName = `${user?.first_name || ''} ${user?.last_name || ''}`.trim()
    const displayName = fullName || user?.email || 'Owner'
    const avatarLetter = displayName.charAt(0).toUpperCase()

    async function handleLogout() {
        try {
            await logoutFromApi()
        } catch (error) {
            console.error('Logout API error:', error)
        } finally {
            localStorage.removeItem('access_token')
            localStorage.removeItem('refresh_token')
            navigate('/signin')
        }
    }

    return (
        <DashboardShell
            portalLabel="Owner Workspace"
            displayName={displayName}
            subtitle={user?.email || 'Workspace Owner'}
            avatarLetter={avatarLetter}
            profilePath="/owner/profile"
            workspaceItems={OWNER_WORKSPACE_ITEMS}
            accountItems={OWNER_ACCOUNT_ITEMS}
            onLogout={handleLogout}
        >
            <Outlet context={user} />
        </DashboardShell>
    )
}

export default OwnerLayout
