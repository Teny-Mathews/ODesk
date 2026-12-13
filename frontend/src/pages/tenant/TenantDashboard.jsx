import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import api from '../../services/api'
import { isRentalCurrent } from '../../utils/rentalPresentation'
import {
    ArrowRightIcon,
    ArrowUpRightIcon,
    BuildingNavIcon,
    CheckCircleIcon,
    ClockIcon,
    NotificationBellIcon,
    PaymentCardIcon,
    PlusIcon,
    RentalsDocIcon,
} from '../../components/common/DashboardIcons'
import './TenantDashboard.css'

function TenantDashboard() {
    const navigate = useNavigate()
    const user = useOutletContext()

    const firstName = user?.first_name || user?.username || 'Tenant'
    const [dashboardData, setDashboardData] = useState({
        activeRentals: null,
        pendingRequests: null,
        totalPayments: null,
        unreadNotifications: null,
    })
    const [sectionErrors, setSectionErrors] = useState({
        rentals: '',
        payments: '',
        notifications: '',
    })
    const [loading, setLoading] = useState(true)

    const getList = (data, key) => {
        if (Array.isArray(data)) return data
        if (Array.isArray(data?.results)) return data.results
        if (Array.isArray(data?.[key])) return data[key]

        return []
    }

    const fetchDashboardData = useCallback(async () => {
        setLoading(true)

        const results = await Promise.allSettled([
            api.get('/rentals/myrentals/'),
            api.get('/payments/tenant/'),
            api.get('/notifications/'),
        ])
        const keys = ['rentals', 'payments', 'notifications']
        const errorMessage = (requestError) =>
            requestError.response?.data?.detail ||
            requestError.response?.data?.error ||
            'Unable to load this dashboard information.'

        setSectionErrors((currentErrors) => {
            const nextErrors = { ...currentErrors }
            results.forEach((result, index) => {
                nextErrors[keys[index]] = result.status === 'rejected'
                    ? errorMessage(result.reason)
                    : ''
            })
            return nextErrors
        })

        results.forEach((result, index) => {
            if (result.status !== 'fulfilled') return

            if (keys[index] === 'rentals') {
                const rentals = getList(result.value.data, 'rentals')
                setDashboardData((currentData) => ({
                    ...currentData,
                    activeRentals: rentals.filter(isRentalCurrent).length,
                    pendingRequests: rentals.filter(
                        rental => rental.status?.toLowerCase() === 'pending'
                    ).length,
                }))
            } else if (keys[index] === 'payments') {
                const payments = getList(result.value.data, 'payments')
                const paidAmount = payments
                    .filter(payment => payment.status?.toLowerCase() === 'paid')
                    .reduce(
                        (total, payment) => total + Number(payment.amount || 0),
                        0
                    )

                setDashboardData((currentData) => ({
                    ...currentData,
                    totalPayments: paidAmount,
                }))
            } else {
                const notifications = getList(result.value.data, 'notifications')
                setDashboardData((currentData) => ({
                    ...currentData,
                    unreadNotifications: notifications.filter(
                        notification => !notification.is_read
                    ).length,
                }))
            }
        })

        setLoading(false)
    }, [])

    useEffect(() => {
        Promise.resolve().then(fetchDashboardData)
    }, [fetchDashboardData])

    const failedSections = Object.entries(sectionErrors)
        .filter(([, message]) => message)
        .map(([section]) => section)

    const unavailableValue = loading ? 'Loading...' : 'Unavailable'

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0,
        }).format(amount)
    }

    return (
        <div className="tenant-dashboard">
            {/* Unified Header */}
            <div className="odesk-overview-header">
                <div>
                    <span className="odesk-eyebrow">TENANT OVERVIEW</span>
                    <h1>Welcome back, {firstName}</h1>
                    <p>
                        Manage your workspace, rentals and payments from one place.
                    </p>
                </div>

                <button
                    type="button"
                    className="odesk-btn odesk-btn-primary"
                    onClick={() => navigate('/tenant/browse-buildings')}
                >
                    <PlusIcon />
                    <span>Browse Offices</span>
                </button>
            </div>

            {failedSections.length > 0 && (
                <div className="odesk-alert" role="alert">
                    <div>
                        <strong>Unable to load some dashboard data</strong>
                        <p>
                            Could not load {failedSections.join(', ')} dashboard data.
                            Previously loaded values are retained where available.
                        </p>
                    </div>
                    <button
                        type="button"
                        className="odesk-btn odesk-btn-secondary"
                        onClick={fetchDashboardData}
                        disabled={loading}
                    >
                        {loading ? 'Retrying...' : 'Retry'}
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
                        <span className="odesk-stat-tag">RENTALS</span>
                    </div>
                    <p className="odesk-stat-title">Active Rentals</p>
                    <h2 className="odesk-stat-value">
                        {dashboardData.activeRentals ?? unavailableValue}
                    </h2>
                    <span className="odesk-stat-desc">
                        Your currently approved offices
                    </span>
                </div>

                <div className="odesk-stat-card">
                    <div className="odesk-stat-card-top">
                        <div className="odesk-stat-icon">
                            <ClockIcon />
                        </div>
                        <span className="odesk-stat-tag">REQUESTS</span>
                    </div>
                    <p className="odesk-stat-title">Pending Requests</p>
                    <h2 className="odesk-stat-value">
                        {dashboardData.pendingRequests ?? unavailableValue}
                    </h2>
                    <span className="odesk-stat-desc">
                        Waiting for owner approval
                    </span>
                </div>

                <div className="odesk-stat-card">
                    <div className="odesk-stat-card-top">
                        <div className="odesk-stat-icon">
                            <PaymentCardIcon />
                        </div>
                        <span className="odesk-stat-tag">PAYMENTS</span>
                    </div>
                    <p className="odesk-stat-title">Total Payments</p>
                    <h2 className="odesk-stat-value tenant-payment-value">
                        {dashboardData.totalPayments === null
                            ? unavailableValue
                            : formatCurrency(dashboardData.totalPayments)}
                    </h2>
                    <span className="odesk-stat-desc">
                        Total amount successfully paid
                    </span>
                </div>

                <div className="odesk-stat-card">
                    <div className="odesk-stat-card-top">
                        <div className="odesk-stat-icon">
                            <NotificationBellIcon />
                        </div>
                        <span className="odesk-stat-tag">UPDATES</span>
                    </div>
                    <p className="odesk-stat-title">Notifications</p>
                    <h2 className="odesk-stat-value">
                        {dashboardData.unreadNotifications ?? unavailableValue}
                    </h2>
                    <span className="odesk-stat-desc">
                        Unread notifications
                    </span>
                </div>
            </div>

            {/* Quick Actions */}
            <div className="tenant-dashboard-section">
                <div className="tenant-section-header">
                    <span className="odesk-eyebrow">GET STARTED</span>
                    <h2>Quick Actions</h2>
                    <p>Everything you need to manage your workspace.</p>
                </div>

                <div className="tenant-quick-actions">
                    <button
                        type="button"
                        className="tenant-quick-action"
                        onClick={() => navigate('/tenant/browse-buildings')}
                    >
                        <div className="tenant-action-icon">
                            <BuildingNavIcon />
                        </div>
                        <div className="tenant-action-content">
                            <h3>Find an Office</h3>
                            <p>
                                Discover available offices and find the right
                                workspace for your needs.
                            </p>
                        </div>
                        <span className="tenant-action-arrow">
                            <ArrowUpRightIcon />
                        </span>
                    </button>

                    <button
                        type="button"
                        className="tenant-quick-action"
                        onClick={() => navigate('/tenant/my-rentals')}
                    >
                        <div className="tenant-action-icon">
                            <RentalsDocIcon />
                        </div>
                        <div className="tenant-action-content">
                            <h3>My Rentals</h3>
                            <p>
                                Track your rental requests and manage your
                                approved offices.
                            </p>
                        </div>
                        <span className="tenant-action-arrow">
                            <ArrowUpRightIcon />
                        </span>
                    </button>

                    <button
                        type="button"
                        className="tenant-quick-action"
                        onClick={() => navigate('/tenant/payments')}
                    >
                        <div className="tenant-action-icon">
                            <PaymentCardIcon />
                        </div>
                        <div className="tenant-action-content">
                            <h3>Payments</h3>
                            <p>
                                Review your payment history and keep track of
                                rental payments.
                            </p>
                        </div>
                        <span className="tenant-action-arrow">
                            <ArrowUpRightIcon />
                        </span>
                    </button>
                </div>
            </div>

            {/* Bottom Information Banner */}
            <div className="tenant-dashboard-footer">
                <div className="tenant-footer-icon">
                    <CheckCircleIcon />
                </div>

                <div className="tenant-footer-copy">
                    <h3>Your workspace, simplified.</h3>
                    <p>
                        Manage your office rentals and stay updated with everything
                        happening in your workspace.
                    </p>
                </div>

                <button
                    type="button"
                    className="odesk-btn odesk-btn-secondary"
                    onClick={() => navigate('/tenant/notifications')}
                >
                    <span>View Updates</span>
                    <ArrowRightIcon />
                </button>
            </div>
        </div>
    )
}

export default TenantDashboard
