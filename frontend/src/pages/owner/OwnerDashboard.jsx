import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import { getOfficeRentalPresentation } from '../../utils/rentalPresentation'
import {
    ArrowRightIcon,
    BuildingNavIcon,
    CheckCircleIcon,
    ClockIcon,
    KeyLeaseIcon,
    OfficeDoorIcon,
    PlusIcon,
    RentalsDocIcon,
} from '../../components/common/DashboardIcons'
import './OwnerDashboard.css'

function OwnerDashboard() {
    const navigate = useNavigate()

    const [user, setUser] = useState(null)
    const [buildings, setBuildings] = useState([])
    const [offices, setOffices] = useState([])
    const [rentals, setRentals] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const firstName =
        user?.first_name ||
        user?.username ||
        'Owner'

    const fetchDashboardData = useCallback(async () => {
        try {
            setLoading(true)
            setError('')

            const [buildingResponse, rentalResponse] = await Promise.all([
                api.get('/buildings/listcreate'),
                api.get('/rentals/owner-requests/'),
            ])

            const buildingList = Array.isArray(buildingResponse.data)
                ? buildingResponse.data
                : buildingResponse.data?.results || []

            setBuildings(buildingList)
            setRentals(
                Array.isArray(rentalResponse.data)
                    ? rentalResponse.data
                    : rentalResponse.data?.results || []
            )

            const officeResponses = await Promise.all(
                buildingList.map((building) =>
                    api.get(`/buildings/${building.id}/offices/`)
                )
            )

            const allOffices = officeResponses.flatMap((response, index) => {
                const officeList = Array.isArray(response.data)
                    ? response.data
                    : response.data?.results || []

                return officeList.map((office) => ({
                    ...office,
                    building_name: buildingList[index].building_name,
                    building_id: buildingList[index].id,
                }))
            })

            setOffices(allOffices)
        } catch (err) {
            console.error('Error fetching dashboard data:', err)
            setError('Failed to load dashboard data. Please try again.')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        Promise.resolve().then(fetchDashboardData)

        async function fetchProfile() {
            try {
                const response = await api.get('/accounts/profile/')
                setUser(response.data)
            } catch (profileError) {
                console.error('Failed to fetch owner profile:', profileError)
            }
        }

        fetchProfile()
    }, [fetchDashboardData])

    const officePresentation = (office) =>
        getOfficeRentalPresentation(office, rentals)

    const rentedOffices = offices.filter(
        (office) =>
            officePresentation(office).phase === 'current' ||
            (office.status === 'rented' && officePresentation(office).phase !== 'reserved')
    ).length

    const reservedOffices = offices.filter(
        (office) => officePresentation(office).phase === 'reserved'
    ).length

    const availableOffices = offices.filter(
        (office) => office.status === 'available'
    ).length

    const maintenanceOffices = offices.filter(
        (office) => office.status === 'maintenance'
    ).length

    const occupancyRate = offices.length > 0
        ? Math.round((rentedOffices / offices.length) * 100)
        : 0

    const recentOffices = [...offices]
        .sort(
            (a, b) =>
                new Date(b.created_at || 0) - new Date(a.created_at || 0)
        )
        .slice(0, 5)

    return (
        <div className="owner-dashboard">
            {/* Unified Header */}
            <div className="odesk-overview-header">
                <div>
                    <span className="odesk-eyebrow">OWNER OVERVIEW</span>
                    <h1>Welcome back, {firstName}</h1>
                    <p>
                        Manage your buildings, offices and rental activities from one place.
                    </p>
                </div>

                <button
                    type="button"
                    className="odesk-btn odesk-btn-primary"
                    onClick={() => navigate('/owner/buildings/add')}
                >
                    <PlusIcon />
                    <span>Add Building</span>
                </button>
            </div>

            {error && (
                <div className="odesk-alert" role="alert">
                    <div>
                        <strong>Something went wrong</strong>
                        <p>{error}</p>
                    </div>
                    <button
                        type="button"
                        className="odesk-btn odesk-btn-secondary"
                        onClick={fetchDashboardData}
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* Unified Summary Stat Cards */}
            <div className="odesk-stats-grid">
                <div className="odesk-stat-card">
                    <div className="odesk-stat-card-top">
                        <div className="odesk-stat-icon">
                            <BuildingNavIcon />
                        </div>
                        <span className="odesk-stat-tag">PORTFOLIO</span>
                    </div>
                    <p className="odesk-stat-title">Total Buildings</p>
                    <h2 className="odesk-stat-value">
                        {loading ? 'Loading...' : buildings.length}
                    </h2>
                    <span className="odesk-stat-desc">Buildings in your portfolio</span>
                </div>

                <div className="odesk-stat-card">
                    <div className="odesk-stat-card-top">
                        <div className="odesk-stat-icon">
                            <OfficeDoorIcon />
                        </div>
                        <span className="odesk-stat-tag">SPACES</span>
                    </div>
                    <p className="odesk-stat-title">Total Offices</p>
                    <h2 className="odesk-stat-value">
                        {loading ? 'Loading...' : offices.length}
                    </h2>
                    <span className="odesk-stat-desc">Office spaces listed</span>
                </div>

                <div className="odesk-stat-card">
                    <div className="odesk-stat-card-top">
                        <div className="odesk-stat-icon">
                            <KeyLeaseIcon />
                        </div>
                        <span className="odesk-stat-tag">OCCUPIED</span>
                    </div>
                    <p className="odesk-stat-title">Rented Offices</p>
                    <h2 className="odesk-stat-value">
                        {loading ? 'Loading...' : rentedOffices}
                    </h2>
                    <span className="odesk-stat-desc">
                        Currently occupied offices
                        {reservedOffices > 0 ? ` · ${reservedOffices} reserved` : ''}
                    </span>
                </div>

                <div className="odesk-stat-card">
                    <div className="odesk-stat-card-top">
                        <div className="odesk-stat-icon">
                            <CheckCircleIcon />
                        </div>
                        <span className="odesk-stat-tag">AVAILABLE</span>
                    </div>
                    <p className="odesk-stat-title">Available Offices</p>
                    <h2 className="odesk-stat-value">
                        {loading ? 'Loading...' : availableOffices}
                    </h2>
                    <span className="odesk-stat-desc">Ready for new tenants</span>
                </div>
            </div>

            {/* Main Dashboard Grid */}
            <div className="owner-dashboard-main-grid">
                {/* Left Content */}
                <div className="owner-dashboard-primary">
                    {/* Occupancy Overview */}
                    <div className="odesk-panel">
                        <div className="odesk-panel-header">
                            <div>
                                <span className="odesk-eyebrow">PORTFOLIO OVERVIEW</span>
                                <h2>Office Occupancy</h2>
                                <p>Overview of your office space availability.</p>
                            </div>
                            <div className="odesk-stat-icon">
                                <ClockIcon />
                            </div>
                        </div>

                        <div className="occupancy-content">
                            <div className="occupancy-percentage">
                                <h3>{loading ? 'Loading...' : `${occupancyRate}%`}</h3>
                                <span>Occupancy rate</span>
                            </div>

                            <div className="occupancy-progress">
                                <div className="occupancy-progress-track">
                                    <div
                                        className="occupancy-progress-fill"
                                        style={{
                                            width: `${loading ? 0 : occupancyRate}%`,
                                        }}
                                    />
                                </div>

                                <div className="occupancy-legend">
                                    <span>
                                        <i className="legend-rented" />
                                        Rented ({rentedOffices})
                                    </span>
                                    <span>
                                        <i className="legend-available" />
                                        Available ({availableOffices})
                                    </span>
                                    <span>
                                        <i className="legend-maintenance" />
                                        Maintenance ({maintenanceOffices})
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="occupancy-footer">
                            <span>Total office spaces</span>
                            <strong>{loading ? 'Loading...' : offices.length}</strong>
                        </div>
                    </div>

                    {/* Recent Offices */}
                    <div className="odesk-panel">
                        <div className="odesk-panel-header recent-panel-heading">
                            <div>
                                <span className="odesk-eyebrow">YOUR PORTFOLIO</span>
                                <h2>Recent Offices</h2>
                                <p>Your latest registered office spaces.</p>
                            </div>

                            <button
                                type="button"
                                className="odesk-btn odesk-btn-secondary"
                                onClick={() => navigate('/owner/offices')}
                            >
                                <span>View All</span>
                                <ArrowRightIcon />
                            </button>
                        </div>

                        {loading ? (
                            <div className="owner-dashboard-empty">
                                <p>Loading office information...</p>
                            </div>
                        ) : recentOffices.length > 0 ? (
                            <div className="owner-recent-office-list">
                                {recentOffices.map((office) => (
                                    <button
                                        type="button"
                                        className="owner-recent-office"
                                        key={`${office.building_id}-${office.id}`}
                                        onClick={() =>
                                            navigate(
                                                `/owner/buildings/${office.building_id}/offices/${office.id}`
                                            )
                                        }
                                    >
                                        <div className="recent-office-icon">
                                            <OfficeDoorIcon />
                                        </div>

                                        <div className="recent-office-details">
                                            <h3>Office {office.office_number}</h3>
                                            <p>{office.building_name}</p>
                                        </div>

                                        <div className="recent-office-meta">
                                            {office.monthly_rent && (
                                                <strong>
                                                    ₹{Number(office.monthly_rent).toLocaleString('en-IN')}
                                                    <small>/month</small>
                                                </strong>
                                            )}

                                            <span
                                                className={`owner-office-status ${officePresentation(office).className}`}
                                            >
                                                {officePresentation(office).label}
                                            </span>
                                        </div>

                                        <span className="recent-office-arrow">
                                            <ArrowRightIcon />
                                        </span>
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className="owner-dashboard-empty">
                                <div className="owner-empty-icon">
                                    <OfficeDoorIcon />
                                </div>
                                <h3>No offices added yet</h3>
                                <p>
                                    Your office spaces will appear here once you add them.
                                </p>
                                <button
                                    type="button"
                                    className="odesk-btn odesk-btn-primary"
                                    onClick={() => navigate('/owner/offices')}
                                >
                                    Manage Offices
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Sidebar Panels */}
                <div className="owner-dashboard-secondary">
                    <div className="odesk-panel">
                        <div className="odesk-panel-header">
                            <div>
                                <span className="odesk-eyebrow">SHORTCUTS</span>
                                <h2>Quick Actions</h2>
                                <p>Manage your workspace.</p>
                            </div>
                        </div>

                        <div className="owner-quick-actions">
                            <button
                                type="button"
                                className="owner-quick-action"
                                onClick={() => navigate('/owner/buildings')}
                            >
                                <span className="quick-action-icon">
                                    <BuildingNavIcon />
                                </span>
                                <span className="quick-action-text">
                                    <strong>My Buildings</strong>
                                    <small>Manage your properties</small>
                                </span>
                                <span className="quick-action-arrow">
                                    <ArrowRightIcon />
                                </span>
                            </button>

                            <button
                                type="button"
                                className="owner-quick-action"
                                onClick={() => navigate('/owner/offices')}
                            >
                                <span className="quick-action-icon">
                                    <OfficeDoorIcon />
                                </span>
                                <span className="quick-action-text">
                                    <strong>My Offices</strong>
                                    <small>Manage office spaces</small>
                                </span>
                                <span className="quick-action-arrow">
                                    <ArrowRightIcon />
                                </span>
                            </button>

                            <button
                                type="button"
                                className="owner-quick-action"
                                onClick={() => navigate('/owner/rentals')}
                            >
                                <span className="quick-action-icon">
                                    <RentalsDocIcon />
                                </span>
                                <span className="quick-action-text">
                                    <strong>Rental Requests</strong>
                                    <small>Review tenant applications</small>
                                </span>
                                <span className="quick-action-arrow">
                                    <ArrowRightIcon />
                                </span>
                            </button>
                        </div>
                    </div>

                    <div className="odesk-panel portfolio-panel">
                        <span className="odesk-eyebrow portfolio-eyebrow">
                            PROPERTY INSIGHT
                        </span>
                        <h2>Your Portfolio</h2>
                        <p>
                            Keep track of your office spaces and their current status.
                        </p>

                        <div className="portfolio-stat-row">
                            <span>Available</span>
                            <strong>{loading ? 'Loading...' : availableOffices}</strong>
                        </div>

                        <div className="portfolio-stat-row">
                            <span>Rented</span>
                            <strong>{loading ? 'Loading...' : rentedOffices}</strong>
                        </div>

                        <div className="portfolio-stat-row">
                            <span>Under maintenance</span>
                            <strong>{loading ? 'Loading...' : maintenanceOffices}</strong>
                        </div>

                        <button
                            type="button"
                            className="odesk-btn odesk-btn-secondary portfolio-manage-btn"
                            onClick={() => navigate('/owner/offices')}
                        >
                            <span>Manage Portfolio</span>
                            <ArrowRightIcon />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default OwnerDashboard
