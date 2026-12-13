import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../../services/api'
import NotificationCard from './NotificationCard'
import { EmptyState, ErrorState, LoadingState } from './DataStates'
import {
    CheckCircleIcon,
    ClockIcon,
    NotificationBellIcon,
    RefreshIcon,
} from './DashboardIcons'
import '../../styles/stage5.css'

const TYPE_OPTIONS = [
    { value: 'all', label: 'All types' },
    { value: 'rental', label: 'Rental' },
    { value: 'payment', label: 'Payment' },
    { value: 'maintenance', label: 'Maintenance' },
    { value: 'review', label: 'Review' },
    { value: 'system', label: 'System' },
]

const STATUS_TABS = [
    { value: 'all', label: 'All' },
    { value: 'unread', label: 'Unread' },
    { value: 'read', label: 'Read' },
]

function NotificationCenter({ eyebrow, subtitle, quickLinks = {} }) {
    const [searchParams] = useSearchParams()

    const [notifications, setNotifications] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [actionError, setActionError] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')
    const [typeFilter, setTypeFilter] = useState('all')
    const [expandedId, setExpandedId] = useState(() => {
        const openId = searchParams.get('open')
        return openId ? String(openId) : null
    })
    const [markingId, setMarkingId] = useState(null)
    const [markAllLoading, setMarkAllLoading] = useState(false)

    const requestRef = useRef(0)

    const fetchNotifications = useCallback(async () => {
        const requestId = requestRef.current + 1
        requestRef.current = requestId

        setLoading(true)
        setError('')

        try {
            const response = await api.get('/notifications/')

            if (requestRef.current !== requestId) return

            const data = response.data
            setNotifications(Array.isArray(data) ? data : data.results || [])
        } catch {
            if (requestRef.current === requestId) {
                setError('Failed to load notifications.')
            }
        } finally {
            if (requestRef.current === requestId) {
                setLoading(false)
            }
        }
    }, [])

    useEffect(() => {
        let active = true

        Promise.resolve().then(() => {
            if (active) fetchNotifications()
        })

        return () => {
            active = false
            requestRef.current += 1
        }
    }, [fetchNotifications])

    const unreadCount = useMemo(
        () => notifications.filter((notification) => !notification.is_read).length,
        [notifications]
    )

    const readCount = notifications.length - unreadCount

    const filteredNotifications = useMemo(() => {
        return notifications.filter((notification) => {
            const isRead = Boolean(notification.is_read)

            const matchesStatus =
                statusFilter === 'all' ||
                (statusFilter === 'unread' && !isRead) ||
                (statusFilter === 'read' && isRead)

            const matchesType =
                typeFilter === 'all' ||
                String(notification.notification_type || '').toLowerCase() === typeFilter

            return matchesStatus && matchesType
        })
    }, [notifications, statusFilter, typeFilter])

    const markAsRead = async (notificationId) => {
        setMarkingId(notificationId)
        setActionError('')

        try {
            await api.patch(`/notifications/${notificationId}/read/`)
            setNotifications((previous) =>
                previous.map((notification) =>
                    notification.id === notificationId
                        ? { ...notification, is_read: true }
                        : notification
                )
            )
        } catch {
            setActionError('Unable to mark this notification as read. Please try again.')
        } finally {
            setMarkingId(null)
        }
    }

    const markAllAsRead = async () => {
        setMarkAllLoading(true)
        setActionError('')

        try {
            await api.patch('/notifications/read-all/')
            setNotifications((previous) =>
                previous.map((notification) => ({ ...notification, is_read: true }))
            )
        } catch {
            setActionError('Unable to mark all notifications as read. Please try again.')
        } finally {
            setMarkAllLoading(false)
        }
    }

    const toggleExpanded = (notification) => {
        const nextId = String(notification.id)

        setExpandedId((current) =>
            current === nextId ? null : nextId
        )
    }

    const counts = {
        all: notifications.length,
        unread: unreadCount,
        read: readCount,
    }

    return (
        <div className="s5-page">
            <header className="s5-header">
                <div>
                    <span className="s5-eyebrow">{eyebrow}</span>
                    <h1>Notifications</h1>
                    <p>{subtitle}</p>
                </div>

                <div className="s5-header-actions">
                    <button
                        type="button"
                        className="s5-btn s5-btn-secondary"
                        onClick={fetchNotifications}
                        disabled={loading}
                    >
                        <RefreshIcon />
                        Refresh
                    </button>

                    {unreadCount > 0 && (
                        <button
                            type="button"
                            className="s5-btn s5-btn-primary"
                            onClick={markAllAsRead}
                            disabled={markAllLoading}
                        >
                            <CheckCircleIcon />
                            {markAllLoading ? 'Marking…' : 'Mark all as read'}
                        </button>
                    )}
                </div>
            </header>

            <div className="s5-stats">
                <div className="s5-stat">
                    <span className="s5-stat-icon"><NotificationBellIcon /></span>
                    <div>
                        <span>Total notifications</span>
                        <strong>{notifications.length}</strong>
                    </div>
                </div>

                <div className="s5-stat">
                    <span className="s5-stat-icon"><ClockIcon /></span>
                    <div>
                        <span>Unread</span>
                        <strong>{unreadCount}</strong>
                    </div>
                </div>

                <div className="s5-stat">
                    <span className="s5-stat-icon"><CheckCircleIcon /></span>
                    <div>
                        <span>Read</span>
                        <strong>{readCount}</strong>
                    </div>
                </div>
            </div>

            {actionError && (
                <div className="s5-alert s5-alert-error" role="alert">
                    <NotificationBellIcon />
                    <span>{actionError}</span>
                </div>
            )}

            <div className="s5-toolbar">
                <div className="s5-tabs" role="tablist" aria-label="Filter notifications by status">
                    {STATUS_TABS.map((tab) => (
                        <button
                            key={tab.value}
                            type="button"
                            role="tab"
                            aria-selected={statusFilter === tab.value}
                            className={statusFilter === tab.value ? 'is-active' : ''}
                            onClick={() => setStatusFilter(tab.value)}
                        >
                            {tab.label}
                            <span className="s5-tab-count">{counts[tab.value]}</span>
                        </button>
                    ))}
                </div>

                <label className="s5-select-field">
                    Type
                    <select
                        className="s5-select"
                        value={typeFilter}
                        onChange={(event) => setTypeFilter(event.target.value)}
                    >
                        {TYPE_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <div className="s5-panel">
                {loading ? (
                    <LoadingState label="Loading notifications…" />
                ) : error ? (
                    <ErrorState
                        title="Notifications unavailable"
                        message={error}
                        onRetry={fetchNotifications}
                    />
                ) : filteredNotifications.length === 0 ? (
                    <EmptyState
                        icon={NotificationBellIcon}
                        title={
                            statusFilter === 'unread'
                                ? 'You are all caught up'
                                : statusFilter === 'read'
                                    ? 'No read notifications yet'
                                    : 'No notifications yet'
                        }
                        message={
                            statusFilter === 'all' && typeFilter === 'all'
                                ? 'Updates about your rentals, payments, maintenance and reviews will appear here.'
                                : 'Try changing the status or type filter.'
                        }
                    />
                ) : (
                    <div className="s5-list">
                        {filteredNotifications.map((notification) => (
                            <NotificationCard
                                key={notification.id}
                                notification={notification}
                                expanded={expandedId === String(notification.id)}
                                onToggle={toggleExpanded}
                                onMarkRead={markAsRead}
                                marking={markingId === notification.id}
                                quickLink={
                                    quickLinks[
                                        String(notification.notification_type || '').toLowerCase()
                                    ]
                                }
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

export default NotificationCenter
