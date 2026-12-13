import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import api from '../services/api'
import './Navbar.css'

const EXPLORE_ITEMS = [
    {
        label: 'Browse All Buildings',
        description: 'Explore commercial buildings and available offices',
        to: '/buildings',
    },
    {
        label: 'Featured Workspaces',
        description: 'View ready-to-rent office spaces with pricing',
        to: '/#featured-workspaces',
    },
    {
        label: 'Explore Locations',
        description: 'Discover available offices by city',
        to: '/#locations',
    },
    {
        label: 'List Your Property',
        description: 'Create an owner account to manage buildings',
        to: '/signup',
    },
]

function Navbar() {
    const [authState, setAuthState] = useState('loading')
    const [role, setRole] = useState('')
    const [dropdownOpen, setDropdownOpen] = useState(false)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [mobileExploreOpen, setMobileExploreOpen] = useState(false)
    const dropdownRef = useRef(null)
    const location = useLocation()

    useEffect(() => {
        let isMounted = true

        async function loadRole() {
            const accessToken = localStorage.getItem('access_token')
            const refreshToken = localStorage.getItem('refresh_token')

            if (!accessToken && !refreshToken) {
                if (isMounted) {
                    setRole('')
                    setAuthState('signed-out')
                }
                return
            }

            try {
                const response = await api.get('/accounts/profile/')
                const userRole = response.data?.role

                if (isMounted) {
                    setRole(userRole === 'tenant' || userRole === 'owner' ? userRole : '')
                    setAuthState(
                        userRole === 'tenant' || userRole === 'owner'
                            ? 'authenticated'
                            : 'signed-out'
                    )
                }
            } catch {
                if (isMounted) {
                    setRole('')
                    setAuthState('signed-out')
                }
            }
        }

        loadRole()

        const handleStorageChange = (event) => {
            if (!event.key || event.key === 'access_token' || event.key === 'refresh_token') {
                setAuthState('loading')
                loadRole()
            }
        }

        window.addEventListener('storage', handleStorageChange)

        return () => {
            isMounted = false
            window.removeEventListener('storage', handleStorageChange)
        }
    }, [])

    useEffect(() => {
        function handleOutsideClick(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setDropdownOpen(false)
            }
        }

        function handleEscape(event) {
            if (event.key === 'Escape') {
                setDropdownOpen(false)
                setMobileMenuOpen(false)
            }
        }

        document.addEventListener('mousedown', handleOutsideClick)
        document.addEventListener('keydown', handleEscape)

        return () => {
            document.removeEventListener('mousedown', handleOutsideClick)
            document.removeEventListener('keydown', handleEscape)
        }
    }, [])

    const isExploreActive =
        location.pathname.startsWith('/buildings') ||
        location.pathname.startsWith('/offices')

    function closeMenus() {
        setDropdownOpen(false)
        setMobileMenuOpen(false)
        setMobileExploreOpen(false)
    }

    return (
        <header className="navbar-wrapper">
            <nav className="navbar" aria-label="Primary navigation">
                <div className="navbar-container">
                    {/* ODesk Logo */}
                    <Link to="/" className="navbar-logo" onClick={closeMenus}>
                        <svg
                            className="navbar-logo-icon"
                            viewBox="0 0 60 48"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            aria-hidden="true"
                        >
                            <path
                                d="M3 43V26L15 19V43H3Z"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinejoin="round"
                            />
                            <path
                                d="M8 29V34M12 26V31"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                            />
                            <path
                                d="M15 43V12L29 4L43 12V43"
                                stroke="currentColor"
                                strokeWidth="2.8"
                                strokeLinejoin="round"
                            />
                            <path
                                d="M43 43V22L55 16V43"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinejoin="round"
                            />
                            <path
                                d="M2 43H56"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                            />
                        </svg>
                        <span>ODesk</span>
                    </Link>

                    {/* Desktop Center Navigation */}
                    <div className="navbar-center">
                        <NavLink
                            to="/"
                            end
                            className={({ isActive }) =>
                                isActive ? 'nav-link active' : 'nav-link'
                            }
                            onClick={closeMenus}
                        >
                            Home
                        </NavLink>

                        <div
                            className="nav-dropdown"
                            ref={dropdownRef}
                            onMouseEnter={() => setDropdownOpen(true)}
                            onMouseLeave={() => setDropdownOpen(false)}
                        >
                            <button
                                type="button"
                                className={`nav-link nav-dropdown-trigger ${
                                    isExploreActive ? 'active' : ''
                                }`}
                                aria-expanded={dropdownOpen}
                                aria-haspopup="true"
                                onClick={() => setDropdownOpen((prev) => !prev)}
                            >
                                <span>Explore Offices</span>
                                <svg
                                    className={`nav-chevron ${dropdownOpen ? 'open' : ''}`}
                                    viewBox="0 0 16 16"
                                    fill="none"
                                    aria-hidden="true"
                                >
                                    <path
                                        d="M4 6L8 10L12 6"
                                        stroke="currentColor"
                                        strokeWidth="1.6"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                </svg>
                            </button>

                            {dropdownOpen && (
                                <div className="nav-dropdown-menu" role="menu">
                                    {EXPLORE_ITEMS.map((item) => (
                                        <Link
                                            key={item.label}
                                            to={item.to}
                                            className="nav-dropdown-item"
                                            role="menuitem"
                                            onClick={closeMenus}
                                        >
                                            <strong>{item.label}</strong>
                                            <span>{item.description}</span>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>

                        <Link
                            to="/#locations"
                            className="nav-link"
                            onClick={closeMenus}
                        >
                            Locations
                        </Link>

                        <NavLink
                            to="/about"
                            className={({ isActive }) =>
                                isActive ? 'nav-link active' : 'nav-link'
                            }
                            onClick={closeMenus}
                        >
                            About
                        </NavLink>

                        <NavLink
                            to="/contact"
                            className={({ isActive }) =>
                                isActive ? 'nav-link active' : 'nav-link'
                            }
                            onClick={closeMenus}
                        >
                            Contact
                        </NavLink>
                    </div>

                    {/* Desktop Actions */}
                    <div className="navbar-actions">
                        {authState === 'signed-out' && (
                            <>
                                <Link to="/signin" className="navbar-signin" onClick={closeMenus}>
                                    Sign In
                                </Link>
                                <Link to="/signup" className="navbar-signup" onClick={closeMenus}>
                                    Sign Up
                                </Link>
                            </>
                        )}

                        {authState === 'authenticated' && (
                            <>
                                <Link
                                    to={`/${role}/dashboard`}
                                    className="navbar-signin"
                                    onClick={closeMenus}
                                >
                                    Dashboard
                                </Link>
                                <Link
                                    to={`/${role}/profile`}
                                    className="navbar-signup"
                                    onClick={closeMenus}
                                >
                                    Profile
                                </Link>
                            </>
                        )}
                    </div>

                    {/* Mobile Hamburger Button */}
                    <button
                        type="button"
                        className="navbar-mobile-toggle"
                        aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                        aria-expanded={mobileMenuOpen}
                        aria-controls="mobile-navigation-drawer"
                        onClick={() => setMobileMenuOpen((prev) => !prev)}
                    >
                        {mobileMenuOpen ? (
                            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path
                                    d="M6 6L18 18M18 6L6 18"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                />
                            </svg>
                        ) : (
                            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path
                                    d="M4 7H20M4 12H20M4 17H20"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                />
                            </svg>
                        )}
                    </button>
                </div>

                {/* Mobile Drawer */}
                {mobileMenuOpen && (
                    <div className="mobile-nav-drawer" id="mobile-navigation-drawer">
                        <div className="mobile-nav-links">
                            <NavLink
                                to="/"
                                end
                                className={({ isActive }) =>
                                    isActive ? 'mobile-nav-link active' : 'mobile-nav-link'
                                }
                                onClick={closeMenus}
                            >
                                Home
                            </NavLink>

                            <div className="mobile-nav-accordion">
                                <button
                                    type="button"
                                    className="mobile-nav-link mobile-nav-accordion-btn"
                                    aria-expanded={mobileExploreOpen}
                                    onClick={() => setMobileExploreOpen((prev) => !prev)}
                                >
                                    <span>Explore Offices</span>
                                    <svg
                                        className={`nav-chevron ${mobileExploreOpen ? 'open' : ''}`}
                                        viewBox="0 0 16 16"
                                        fill="none"
                                        aria-hidden="true"
                                    >
                                        <path
                                            d="M4 6L8 10L12 6"
                                            stroke="currentColor"
                                            strokeWidth="1.6"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                    </svg>
                                </button>

                                {mobileExploreOpen && (
                                    <div className="mobile-nav-sublinks">
                                        {EXPLORE_ITEMS.map((item) => (
                                            <Link
                                                key={item.label}
                                                to={item.to}
                                                className="mobile-nav-sublink"
                                                onClick={closeMenus}
                                            >
                                                {item.label}
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <Link
                                to="/#locations"
                                className="mobile-nav-link"
                                onClick={closeMenus}
                            >
                                Locations
                            </Link>

                            <NavLink
                                to="/about"
                                className={({ isActive }) =>
                                    isActive ? 'mobile-nav-link active' : 'mobile-nav-link'
                                }
                                onClick={closeMenus}
                            >
                                About
                            </NavLink>

                            <NavLink
                                to="/contact"
                                className={({ isActive }) =>
                                    isActive ? 'mobile-nav-link active' : 'mobile-nav-link'
                                }
                                onClick={closeMenus}
                            >
                                Contact
                            </NavLink>
                        </div>

                        <div className="mobile-nav-actions">
                            {authState === 'signed-out' && (
                                <>
                                    <Link
                                        to="/signin"
                                        className="navbar-signin"
                                        onClick={closeMenus}
                                    >
                                        Sign In
                                    </Link>
                                    <Link
                                        to="/signup"
                                        className="navbar-signup"
                                        onClick={closeMenus}
                                    >
                                        Sign Up
                                    </Link>
                                </>
                            )}

                            {authState === 'authenticated' && (
                                <>
                                    <Link
                                        to={`/${role}/dashboard`}
                                        className="navbar-signin"
                                        onClick={closeMenus}
                                    >
                                        Dashboard
                                    </Link>
                                    <Link
                                        to={`/${role}/profile`}
                                        className="navbar-signup"
                                        onClick={closeMenus}
                                    >
                                        Profile
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </nav>
        </header>
    )
}

export default Navbar
