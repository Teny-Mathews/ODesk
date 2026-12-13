import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import api from '../../services/api'
import PaymentCard from '../../components/common/PaymentCard'
import { EmptyState, ErrorState, LoadingState } from '../../components/common/DataStates'
import {
    CheckCircleIcon,
    ClockIcon,
    PaymentCardIcon,
    RefreshIcon,
    SearchIcon,
} from '../../components/common/DashboardIcons'
import { formatCurrency } from '../../utils/format'
import '../../styles/stage5.css'

const STATUS_TABS = [
    { value: 'all', label: 'All' },
    { value: 'paid', label: 'Paid' },
    { value: 'pending', label: 'Pending' },
    { value: 'overdue', label: 'Overdue' },
]

function TenantPayments() {
    const [payments, setPayments] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')
    const [search, setSearch] = useState('')

    const requestRef = useRef(0)

    const fetchPayments = useCallback(async () => {
        const requestId = requestRef.current + 1
        requestRef.current = requestId

        setLoading(true)
        setError('')

        try {
            const response = await api.get('/payments/tenant/')

            if (requestRef.current !== requestId) return

            const data = response.data
            setPayments(
                Array.isArray(data)
                    ? data
                    : data.results || data.payments || []
            )
        } catch {
            if (requestRef.current === requestId) {
                setError('Failed to load payment records.')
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
            if (active) fetchPayments()
        })

        return () => {
            active = false
            requestRef.current += 1
        }
    }, [fetchPayments])

    const counts = useMemo(() => {
        const next = { all: payments.length, paid: 0, pending: 0, overdue: 0 }

        payments.forEach((payment) => {
            const status = String(payment.status || '').toLowerCase()

            if (status === 'paid' || status === 'pending' || status === 'overdue') {
                next[status] += 1
            }
        })

        return next
    }, [payments])

    const totalPaid = useMemo(
        () => payments
            .filter((payment) => String(payment.status).toLowerCase() === 'paid')
            .reduce((total, payment) => total + Number(payment.amount || 0), 0),
        [payments]
    )

    const filteredPayments = useMemo(() => {
        const query = search.trim().toLowerCase()

        return payments.filter((payment) => {
            const status = String(payment.status || '').toLowerCase()
            const matchesStatus = statusFilter === 'all' || status === statusFilter

            if (!matchesStatus) return false
            if (!query) return true

            const rental = payment.rental_details || {}
            const office = rental.office_space_details || {}
            const building = office.building || {}

            const haystack = [
                payment.id,
                payment.payment_type,
                payment.status,
                payment.payment_method,
                payment.transaction_id,
                office.office_number,
                building.building_name,
            ]
                .join(' ')
                .toLowerCase()

            return haystack.includes(query)
        })
    }, [payments, statusFilter, search])

    return (
        <div className="s5-page">
            <header className="s5-header">
                <div>
                    <span className="s5-eyebrow">Tenant workspace</span>
                    <h1>My Payments</h1>
                    <p>Track your rent and security deposit payment records.</p>
                </div>

                <div className="s5-header-actions">
                    <button
                        type="button"
                        className="s5-btn s5-btn-secondary"
                        onClick={fetchPayments}
                        disabled={loading}
                    >
                        <RefreshIcon />
                        Refresh
                    </button>
                </div>
            </header>

            <div className="s5-stats">
                <div className="s5-stat">
                    <span className="s5-stat-icon"><PaymentCardIcon /></span>
                    <div>
                        <span>Total records</span>
                        <strong>{payments.length}</strong>
                    </div>
                </div>

                <div className="s5-stat">
                    <span className="s5-stat-icon"><CheckCircleIcon /></span>
                    <div>
                        <span>Total paid</span>
                        <strong>{formatCurrency(totalPaid)}</strong>
                    </div>
                </div>

                <div className="s5-stat">
                    <span className="s5-stat-icon"><ClockIcon /></span>
                    <div>
                        <span>Pending</span>
                        <strong>{counts.pending}</strong>
                    </div>
                </div>

                <div className="s5-stat">
                    <span className="s5-stat-icon"><ClockIcon /></span>
                    <div>
                        <span>Overdue</span>
                        <strong>{counts.overdue}</strong>
                    </div>
                </div>
            </div>

            <div className="s5-toolbar">
                <div className="s5-tabs" role="tablist" aria-label="Filter payments by status">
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

                <div className="s5-filter-group">
                    <label className="s5-search">
                        <SearchIcon />
                        <input
                            type="search"
                            className="s5-input"
                            placeholder="Search office, building, transaction…"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            aria-label="Search payments"
                        />
                    </label>
                </div>
            </div>

            <div className="s5-panel">
                <div className="s5-panel-head">
                    <div>
                        <h2>Payment records</h2>
                        <p>
                            {filteredPayments.length} of {payments.length} record{payments.length === 1 ? '' : 's'}
                        </p>
                    </div>
                </div>

                {loading ? (
                    <LoadingState label="Loading payment records…" />
                ) : error ? (
                    <ErrorState
                        title="Payments unavailable"
                        message={error}
                        onRetry={fetchPayments}
                    />
                ) : filteredPayments.length === 0 ? (
                    <EmptyState
                        icon={PaymentCardIcon}
                        title="No payments found"
                        message={
                            statusFilter === 'all' && !search
                                ? 'Your payment records will appear here.'
                                : 'Try changing the status filter or search term.'
                        }
                    />
                ) : (
                    <div className="s5-list">
                        {filteredPayments.map((payment) => (
                            <PaymentCard
                                key={payment.id}
                                payment={payment}
                                detailsTo={`/tenant/payments/${payment.id}`}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

export default TenantPayments
