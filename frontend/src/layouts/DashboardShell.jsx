import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import ODeskBrand from '../components/common/ODeskBrand'
import {
    CloseIcon,
    LogoutIcon,
    MenuIcon,
    ProfileUserIcon,
} from '../components/common/DashboardIcons'

function DashboardShell({
    portalLabel,
    displayName,
    subtitle,
    avatarLetter,
    profilePath,
    workspaceItems,
    accountItems,
    onLogout,
    children,
}) {
    const [sidebarOpen, setSidebarOpen] = useState(false)
    const location = useLocation()

    useEffect(() => {
        function handleKeyDown(event) {
            if (event.key === 'Escape') {
                setSidebarOpen(false)
            }
        }
        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [])

    function closeSidebar() {
        setSidebarOpen(false)
    }

    function renderNavLink(item) {
        const Icon = item.icon
        const customClassName = item.isActive
            ? () => (item.isActive(location.pathname) ? 'odesk-nav-item active' : 'odesk-nav-item')
            : ({ isActive }) => (isActive ? 'odesk-nav-item active' : 'odesk-nav-item')

        return (
            <NavLink
                key={item.to}
                to={item.to}
                end={Boolean(item.end)}
                className={customClassName}
                onClick={closeSidebar}
            >
                <Icon className="odesk-nav-item-icon" />
                <span>{item.label}</span>
            </NavLink>
        )
    }

    return (
        <div className="odesk-dashboard-shell">
            {sidebarOpen && (
                <div
                    className="odesk-sidebar-backdrop"
                    onClick={closeSidebar}
                    aria-hidden="true"
                />
            )}

            <aside className={`odesk-sidebar ${sidebarOpen ? 'open' : ''}`}>
                <div className="odesk-sidebar-brand-row">
                    <ODeskBrand to="/" variant="light" onClick={closeSidebar} />
                    <button
                        type="button"
                        className="odesk-sidebar-close"
                        aria-label="Close navigation menu"
                        onClick={closeSidebar}
                    >
                        <CloseIcon />
                    </button>
                </div>

                <div className="odesk-sidebar-user">
                    <div className="odesk-sidebar-avatar">{avatarLetter}</div>
                    <div className="odesk-sidebar-user-info">
                        <strong>{displayName}</strong>
                        <small>{subtitle}</small>
                    </div>
                </div>

                <div className="odesk-sidebar-section">
                    <div>
                        <p className="odesk-sidebar-label">WORKSPACE</p>
                        <nav className="odesk-sidebar-nav" aria-label="Workspace navigation">
                            {workspaceItems.map(renderNavLink)}
                        </nav>
                    </div>

                    {accountItems?.length > 0 && (
                        <div>
                            <p className="odesk-sidebar-label">ACCOUNT</p>
                            <nav className="odesk-sidebar-nav" aria-label="Account navigation">
                                {accountItems.map(renderNavLink)}
                            </nav>
                        </div>
                    )}
                </div>

                <div className="odesk-sidebar-bottom">
                    <button
                        type="button"
                        onClick={onLogout}
                        className="odesk-logout-btn"
                    >
                        <LogoutIcon className="odesk-nav-item-icon" />
                        <span>Logout</span>
                    </button>
                    <p className="odesk-sidebar-footer-note">ODesk Workspace</p>
                </div>
            </aside>

            <div className="odesk-workspace-column">
                <header className="odesk-topbar">
                    <div className="odesk-topbar-left">
                        <button
                            type="button"
                            className="odesk-topbar-menu-btn"
                            aria-label="Open navigation menu"
                            aria-expanded={sidebarOpen}
                            onClick={() => setSidebarOpen(true)}
                        >
                            <MenuIcon />
                        </button>

                        <div className="odesk-topbar-mobile-brand">
                            <ODeskBrand to="/" variant="dark" />
                        </div>

                        <span className="odesk-topbar-portal-tag">{portalLabel}</span>
                    </div>

                    <div className="odesk-topbar-actions">
                        <Link to="/" className="odesk-btn odesk-btn-secondary">
                            Explore Public Site
                        </Link>
                        <Link to={profilePath} className="odesk-topbar-profile-link">
                            <span className="odesk-topbar-profile-avatar">
                                {avatarLetter || <ProfileUserIcon />}
                            </span>
                            <span>{displayName}</span>
                        </Link>
                    </div>
                </header>

                <main className="odesk-main-content">{children}</main>
            </div>
        </div>
    )
}

export default DashboardShell
