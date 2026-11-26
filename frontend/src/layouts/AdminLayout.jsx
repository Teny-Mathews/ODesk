import { NavLink, Outlet } from 'react-router-dom'
import './AdminLayout.css'
import '../pages/AdminDashboard.css'

function AdminLayout() {
    return (
        <div className="admin-dashboard">

            {/* Sidebar */}
            <aside className="admin-sidebar">

                <div className="admin-logo">
                    ODesk<span>.</span>
                    <small>ADMIN PANEL</small>
                </div>

                <div className="admin-profile">
                    <div className="admin-avatar">A</div>

                    <div className="admin-profile-info">
                        <h3>Administrator</h3>
                        <p>Super Admin</p>
                    </div>
                </div>

                <nav className="admin-nav">

                    <p className="admin-nav-title">MAIN MENU</p>

                    <NavLink to="/admin-dashboard" className={({ isActive }) => isActive ? 'admin-nav-link active' : 'admin-nav-link'}>
                        <span>▦</span>
                        Dashboard
                    </NavLink>

                    <NavLink to="/admin-dashboard/users" className={({ isActive }) => isActive ? 'admin-nav-link active' : 'admin-nav-link'}>
                        <span>♙</span>
                        Users
                    </NavLink>

                    <NavLink to="/admin-dashboard/buildings" className={({ isActive }) => isActive ? 'admin-nav-link active' : 'admin-nav-link'}>
                        <span>▤</span>
                        Buildings
                    </NavLink>

                    <NavLink to="/admin-dashboard/offices" className={({ isActive }) => isActive ? 'admin-nav-link active' : 'admin-nav-link'}>
                        <span>▣</span>
                        Office Spaces
                    </NavLink>

                    <NavLink to="/admin-dashboard/rentals" className={({ isActive }) => isActive ? 'admin-nav-link active' : 'admin-nav-link'}>
                        <span>⇄</span>
                        Rentals
                    </NavLink>

                    <NavLink to="/admin-dashboard/payments" className={({ isActive }) => isActive ? 'admin-nav-link active' : 'admin-nav-link'}>
                        <span>₹</span>
                        Payments
                    </NavLink>

                    <NavLink to="/admin-dashboard/reviews" className={({ isActive }) => isActive ? 'admin-nav-link active' : 'admin-nav-link'}>
                        <span>☆</span>
                        Reviews
                    </NavLink>

                    <NavLink to="/admin-dashboard/maintenance" className={({ isActive }) => isActive ? 'admin-nav-link active' : 'admin-nav-link'}>
                        <span>⚒</span>
                        Maintenance
                    </NavLink>

                    <p className="admin-nav-title admin-nav-bottom-title">
                        ACCOUNT
                    </p>

                    <NavLink to="/admin-dashboard/settings" className={({ isActive }) => isActive ? 'admin-nav-link active' : 'admin-nav-link'}>
                        <span>⚙</span>
                        Settings
                    </NavLink>

                    <NavLink to="/login" className="admin-nav-link">
                        <span>↪</span>
                        Logout
                    </NavLink>

                </nav>

            </aside>

            {/* Main Content */}
            <main className="admin-main">

                {/* Topbar */}
                <header className="admin-topbar">
                    <div>
                        <h2>Admin Panel</h2>
                        <p>Workspace management system</p>
                    </div>

                    <div className="admin-topbar-right">
                        <div className="admin-notification">♧</div>

                        <div className="admin-topbar-profile">
                            <div className="admin-avatar">A</div>
                            <span>Admin</span>
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <div className="admin-content">
                    <Outlet />
                </div>

            </main>

        </div>
    )
}

export default AdminLayout
