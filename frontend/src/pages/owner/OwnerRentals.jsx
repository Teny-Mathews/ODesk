import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../../services/api'
import OwnerRentalCard from '../../components/owner/OwnerRentalCard'
import OwnerRentalDecisionDialog from '../../components/owner/OwnerRentalDecisionDialog'
import {
    ClockIcon,
    KeyLeaseIcon,
    PaymentCardIcon,
    RentalsDocIcon,
} from '../../components/common/DashboardIcons'
import {
    OWNER_RENTAL_SECTIONS,
    formatCurrency,
    getApprovedTotals,
    getOfficeLabel,
    getRentalList,
    getRentalSection,
    getSectionCounts,
    getTenantName,
} from '../../utils/ownerRentals'
import './OwnerRentals.css'

const SECTION_EMPTY_STATES = {
    requests: {
        title: 'No pending requests',
        description: 'New tenant rental applications will appear here for review.',
    },
    active: {
        title: 'No active rentals',
        description: 'Approved rentals and their current lease terms will appear here.',
    },
    history: {
        title: 'No rental history',
        description: 'Completed, rejected and cancelled rentals will appear here.',
    },
}

function OwnerRentals() {
    const [searchParams, setSearchParams] = useSearchParams()
    const requestedSection = searchParams.get('filter')
    const activeSection = OWNER_RENTAL_SECTIONS.some(
        (section) => section.id === requestedSection
    )
        ? requestedSection
        : 'requests'

    const [rentals, setRentals] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [search, setSearch] = useState('')
    const [historyStatus, setHistoryStatus] = useState('all')
    const [decision, setDecision] = useState(null)
    const [decisionError, setDecisionError] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const requestIdRef = useRef(0)

    const fetchRentals = useCallback(async ({ silent = false } = {}) => {
        const requestId = requestIdRef.current + 1
        requestIdRef.current = requestId

        if (!silent) {
            setLoading(true)
            setError('')
        }

        try {
            const response = await api.get('/rentals/owner-requests/')

            if (requestId !== requestIdRef.current) return

            setRentals(getRentalList(response.data))
            setError('')
        } catch (requestError) {
            if (requestId !== requestIdRef.current) return

            setError(
                requestError.response?.data?.error ||
                requestError.response?.data?.detail ||
                'Rentals could not be loaded. Please try again.'
            )
        } finally {
            if (requestId === requestIdRef.current && !silent) {
                setLoading(false)
            }
        }
    }, [])

    useEffect(() => {
        Promise.resolve().then(() => fetchRentals())

        return () => {
            // Invalidate in-flight requests so their results are discarded.
            requestIdRef.current += 1
        }
    }, [fetchRentals])

    const counts = useMemo(() => getSectionCounts(rentals), [rentals])
    const approvedTotals = useMemo(() => getApprovedTotals(rentals), [rentals])

    const visibleRentals = useMemo(() => {
        const query = search.trim().toLowerCase()

        return rentals.filter((rental) => {
            if (getRentalSection(rental) !== activeSection) return false

            const status = String(rental.status || '').toLowerCase()
            if (
                activeSection === 'history' &&
                historyStatus !== 'all' &&
                status !== historyStatus
            ) {
                return false
            }

            if (!query) return true

            const tenant = rental.tenant_details || {}
            const office = rental.office_space_details || {}
            const building = office.building || {}

            const searchable = [
                getTenantName(tenant),
                tenant.username,
                tenant.email,
                office.office_number,
                building.building_name,
                building.city,
                building.district,
                rental.id,
            ].filter(Boolean).join(' ').toLowerCase()

            return searchable.includes(query)
        })
    }, [activeSection, historyStatus, rentals, search])

    const chooseSection = (sectionId) => {
        const next = new URLSearchParams(searchParams)

        if (sectionId === 'requests') next.delete('filter')
        else next.set('filter', sectionId)

        setHistoryStatus('all')
        setSearchParams(next, { replace: true })
    }

    const requestDecision = (rental, action) => {
        if (submitting) return
        setDecisionError('')
        setSuccess('')
        setDecision({ rental, action })
    }

    const closeDecision = () => {
        if (submitting) return
        setDecision(null)
        setDecisionError('')
    }

    const confirmDecision = async () => {
        if (!decision || submitting) return

        const rentalId = decision.rental.id
        const action = decision.action

        setSubmitting(true)
        setDecisionError('')
        setError('')
        setSuccess('')

        try {
            await api.post(
                `/rentals/owner-requests/${rentalId}/decision/`,
                { action }
            )

            setSuccess(
                `Rental request #${rentalId} was ${action === 'approve' ? 'approved' : 'rejected'}.`
            )
            setDecision(null)

            // Approval can also reject competing requests, so refresh the list.
            await fetchRentals({ silent: true })
        } catch (requestError) {
            setDecisionError(
                requestError.response?.data?.error ||
                requestError.response?.data?.detail ||
                `The request could not be ${action === 'approve' ? 'approved' : 'rejected'}. Please try again.`
            )
        } finally {
            setSubmitting(false)
        }
    }

    const busyAction = submitting && decision
        ? decision.action
        : ''
    const emptyState = SECTION_EMPTY_STATES[activeSection]

    return (
        <main className="owner-rentals-page">
            <header className="owner-rentals-header">
                <div>
                    <span className="owner-rentals-eyebrow">OWNER WORKSPACE</span>
                    <h1>Rentals</h1>
                    <p>Review tenant requests, manage active leases, and track rental history.</p>
                </div>

                <button
                    type="button"
                    className="owner-rentals-refresh"
                    onClick={() => fetchRentals()}
                    disabled={loading}
                >
                    {loading ? 'Refreshing…' : 'Refresh'}
                </button>
            </header>

            {error && (
                <div className="owner-rentals-alert error" role="alert">
                    <span>{error}</span>
                    <button type="button" onClick={() => fetchRentals()}>Try again</button>
                </div>
            )}

            {success && (
                <div className="owner-rentals-alert success" role="status">
                    <span>{success}</span>
                    <button type="button" onClick={() => setSuccess('')}>Dismiss</button>
                </div>
            )}

            <section className="owner-rentals-overview" aria-label="Rental overview">
                <div className="owner-rentals-stat">
                    <span className="owner-rentals-stat-icon pending">
                        <ClockIcon />
                    </span>
                    <div>
                        <span>Pending requests</span>
                        <strong>{counts.requests}</strong>
                    </div>
                </div>

                <div className="owner-rentals-stat">
                    <span className="owner-rentals-stat-icon active">
                        <KeyLeaseIcon />
                    </span>
                    <div>
                        <span>Active rentals</span>
                        <strong>{counts.active}</strong>
                    </div>
                </div>

                <div className="owner-rentals-stat">
                    <span className="owner-rentals-stat-icon history">
                        <RentalsDocIcon />
                    </span>
                    <div>
                        <span>Rental history</span>
                        <strong>{counts.history}</strong>
                    </div>
                </div>

                <div className="owner-rentals-stat">
                    <span className="owner-rentals-stat-icon value">
                        <PaymentCardIcon />
                    </span>
                    <div>
                        <span>Monthly rental value</span>
                        <strong>{formatCurrency(approvedTotals.monthlyRent)}</strong>
                    </div>
                </div>
            </section>

            <section className="owner-rentals-content">
                <div className="owner-rentals-content-header">
                    <div>
                        <h2>Rental activity</h2>
                        <p>
                            {visibleRentals.length} of {rentals.length} rental
                            {rentals.length === 1 ? '' : 's'} shown
                        </p>
                    </div>

                    {rentals.length > 0 && (
                        <label className="owner-rentals-search">
                            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                                <circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.75" />
                                <path d="M13.2 13.2L17 17" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                            </svg>
                            <span className="visually-hidden">Search rentals</span>
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search tenant, office or building"
                            />
                        </label>
                    )}
                </div>

                <div className="owner-rentals-tabs" role="tablist" aria-label="Rental sections">
                    {OWNER_RENTAL_SECTIONS.map((section) => (
                        <button
                            key={section.id}
                            type="button"
                            role="tab"
                            aria-selected={activeSection === section.id}
                            className={activeSection === section.id ? 'active' : ''}
                            onClick={() => chooseSection(section.id)}
                        >
                            {section.label}
                            <span>{counts[section.id]}</span>
                        </button>
                    ))}
                </div>

                {activeSection === 'history' && rentals.length > 0 && (
                    <div className="owner-rentals-filters">
                        <label className="owner-rentals-status-filter">
                            <span>Status</span>
                            <select
                                value={historyStatus}
                                onChange={(event) => setHistoryStatus(event.target.value)}
                            >
                                <option value="all">All outcomes</option>
                                <option value="completed">Completed</option>
                                <option value="rejected">Rejected</option>
                                <option value="cancelled">Cancelled</option>
                            </select>
                        </label>
                    </div>
                )}

                {loading ? (
                    <div className="owner-rentals-state" role="status">
                        <span className="owner-rentals-spinner" aria-hidden="true"></span>
                        <h3>Loading rentals</h3>
                        <p>Your rental activity is on its way.</p>
                    </div>
                ) : rentals.length === 0 ? (
                    <div className="owner-rentals-state">
                        <span className="owner-rentals-state-icon">
                            <RentalsDocIcon />
                        </span>
                        <h3>No rental activity yet</h3>
                        <p>Tenant requests and approved rentals will appear here.</p>
                    </div>
                ) : visibleRentals.length === 0 ? (
                    <div className="owner-rentals-state">
                        <span className="owner-rentals-state-icon">
                            <RentalsDocIcon />
                        </span>
                        <h3>
                            {search || historyStatus !== 'all'
                                ? 'No matching rentals'
                                : emptyState.title}
                        </h3>
                        <p>
                            {search
                                ? 'Try a different tenant, office or building name.'
                                : historyStatus !== 'all'
                                    ? 'No rentals match this status filter.'
                                    : emptyState.description}
                        </p>
                    </div>
                ) : (
                    <div className="owner-rentals-list">
                        {visibleRentals.map((rental) => (
                            <OwnerRentalCard
                                key={rental.id}
                                rental={rental}
                                busyAction={
                                    decision && String(decision.rental.id) === String(rental.id)
                                        ? busyAction
                                        : ''
                                }
                                onApprove={(item) => requestDecision(item, 'approve')}
                                onReject={(item) => requestDecision(item, 'reject')}
                            />
                        ))}
                    </div>
                )}
            </section>

            <OwnerRentalDecisionDialog
                open={Boolean(decision)}
                action={decision?.action}
                tenantName={
                    decision
                        ? getTenantName(decision.rental.tenant_details) || 'this tenant'
                        : ''
                }
                officeLabel={
                    decision
                        ? getOfficeLabel(decision.rental.office_space_details, decision.rental)
                        : ''
                }
                error={decisionError}
                submitting={submitting}
                onCancel={closeDecision}
                onConfirm={confirmDecision}
            />
        </main>
    )
}

export default OwnerRentals
