import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import api from '../../services/api'
import RentalStatusBadge from '../../components/owner/RentalStatusBadge'
import OwnerRentalDecisionDialog from '../../components/owner/OwnerRentalDecisionDialog'
import {
    ArrowUpRightIcon,
    BuildingNavIcon,
    OfficeDoorIcon,
    PaymentCardIcon,
    RentalsDocIcon,
} from '../../components/common/DashboardIcons'
import {
    formatCurrency,
    formatDate,
    formatDateTime,
    getBuildingLocation,
    getDurationLabel,
    getOfficeLabel,
    getPaymentRentalId,
    getRentalList,
    getTenantContact,
    getTenantInitial,
    getTenantName,
} from '../../utils/ownerRentals'
import './OwnerRentalDetails.css'

function getPaymentTypeLabel(type) {
    if (type === 'security_deposit') return 'Security deposit'
    if (type === 'rent') return 'Monthly rent'

    const text = String(type || 'Payment').replace(/_/g, ' ')
    return `${text.charAt(0).toUpperCase()}${text.slice(1)}`
}

function getPaymentStatusLabel(status) {
    const text = String(status || 'Unknown')
    return `${text.charAt(0).toUpperCase()}${text.slice(1)}`
}

function getStatusNote(rental) {
    const status = String(rental?.status || '').toLowerCase()

    if (status === 'pending') {
        return 'This application is waiting for your approval decision.'
    }

    if (status === 'approved') {
        return `Lease confirmed from ${formatDate(rental.start_date)} to ${formatDate(rental.end_date)}.`
    }

    if (status === 'rejected') return 'This rental request was rejected.'
    if (status === 'cancelled') return 'The tenant cancelled this rental request.'
    if (status === 'completed') return 'This rental has been completed.'
    return 'Status information is limited for this rental.'
}

function OwnerRentalDetails() {
    const { id } = useParams()
    const routerLocation = useLocation()
    const stateRental = routerLocation.state?.rental
    const [rental, setRental] = useState(
        stateRental && String(stateRental.id) === String(id) ? stateRental : null
    )
    const [payments, setPayments] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [paymentError, setPaymentError] = useState('')
    const [success, setSuccess] = useState('')
    const [decision, setDecision] = useState(null)
    const [decisionError, setDecisionError] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const requestIdRef = useRef(0)

    const fetchDetails = useCallback(async ({ silent = false } = {}) => {
        const requestId = requestIdRef.current + 1
        requestIdRef.current = requestId

        if (!silent) {
            setLoading(true)
            setError('')
            setPaymentError('')
        }

        const [rentalResult, paymentResult] = await Promise.allSettled([
            api.get('/rentals/owner-requests/'),
            api.get('/payments/owner/'),
        ])

        if (requestId !== requestIdRef.current) return

        if (rentalResult.status === 'fulfilled') {
            const foundRental = getRentalList(rentalResult.value.data).find(
                (item) => String(item.id) === String(id)
            )

            setRental(foundRental || null)
            setError(foundRental ? '' : 'This rental could not be found for your account.')
        } else {
            setError(
                rentalResult.reason?.response?.data?.detail ||
                'Rental details could not be refreshed.'
            )
        }

        if (paymentResult.status === 'fulfilled') {
            const rentalPayments = getRentalList(paymentResult.value.data).filter(
                (payment) => String(getPaymentRentalId(payment)) === String(id)
            )

            setPayments(rentalPayments)
            setPaymentError('')
        } else {
            setPaymentError('Payment records are temporarily unavailable.')
        }

        if (!silent) setLoading(false)
    }, [id])

    useEffect(() => {
        Promise.resolve().then(() => fetchDetails())

        return () => {
            // Invalidate in-flight requests so their results are discarded.
            requestIdRef.current += 1
        }
    }, [fetchDetails])

    const requestDecision = (action) => {
        if (submitting || !rental) return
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

            await fetchDetails({ silent: true })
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

    if (loading && !rental) {
        return (
            <main className="owner-rental-details-page">
                <div className="owner-rental-details-state" role="status">
                    <span className="owner-rental-details-spinner" aria-hidden="true"></span>
                    <h2>Loading rental details</h2>
                    <p>Rental information is on its way.</p>
                </div>
            </main>
        )
    }

    if (!rental) {
        return (
            <main className="owner-rental-details-page">
                <div className="owner-rental-details-state">
                    <span className="owner-rental-details-state-icon">
                        <RentalsDocIcon />
                    </span>
                    <h2>Rental details unavailable</h2>
                    <p>{error || 'This rental may not belong to your account.'}</p>
                    <Link className="owner-rental-details-back-button" to="/owner/rentals">
                        Back to rentals
                    </Link>
                </div>
            </main>
        )
    }

    const tenant = rental.tenant_details || {}
    const office = rental.office_space_details || {}
    const building = office.building || {}
    const officeLabel = getOfficeLabel(office, rental)
    const buildingName = building.building_name || 'Building details unavailable'
    const tenantName = getTenantName(tenant) || `Tenant #${tenant.id || rental.tenant || '—'}`
    const buildingLocation = getBuildingLocation(building)
    const status = String(rental.status || '').toLowerCase()
    const isPending = status === 'pending'
    const officePath = office.id && building.id
        ? `/owner/buildings/${building.id}/offices/${office.id}`
        : ''
    const buildingPath = building.id ? `/owner/buildings/${building.id}` : ''
    const initialAmount = Number(rental.monthly_rent || 0) + Number(rental.security_deposit || 0)

    return (
        <main className="owner-rental-details-page">
            <header className="owner-rental-details-header">
                <Link className="owner-rental-details-back" to="/owner/rentals">
                    ← Back to rentals
                </Link>

                <div className="owner-rental-details-title-row">
                    <div>
                        <span className="owner-rental-details-eyebrow">RENTAL #{rental.id}</span>
                        <h1>{officeLabel}</h1>
                        <p>{buildingName}</p>
                    </div>
                    <RentalStatusBadge rental={rental} />
                </div>
            </header>

            {error && (
                <div className="owner-rental-details-alert error" role="alert">
                    <span>{error}</span>
                    <button type="button" onClick={() => fetchDetails()}>Try again</button>
                </div>
            )}

            {success && (
                <div className="owner-rental-details-alert success" role="status">
                    <span>{success}</span>
                    <button type="button" onClick={() => setSuccess('')}>Dismiss</button>
                </div>
            )}

            <section className="owner-rental-details-summary" aria-label="Rental summary">
                <div>
                    <span>Monthly rent</span>
                    <strong>{formatCurrency(rental.monthly_rent)}</strong>
                </div>
                <div>
                    <span>Security deposit</span>
                    <strong>{formatCurrency(rental.security_deposit)}</strong>
                </div>
                <div>
                    <span>Initial amount</span>
                    <strong>{formatCurrency(initialAmount)}</strong>
                </div>
                <div>
                    <span>Lease duration</span>
                    <strong>{getDurationLabel(rental.duration_months)}</strong>
                </div>
            </section>

            <div className="owner-rental-details-layout">
                <div className="owner-rental-details-main">
                    <section className="owner-rental-details-panel">
                        <div className="owner-rental-details-panel-header">
                            <h2>Tenant information</h2>
                        </div>

                        <div className="owner-rental-details-tenant">
                            <span className="owner-rental-details-avatar" aria-hidden="true">
                                {getTenantInitial(tenant)}
                            </span>
                            <div>
                                <strong>{tenantName}</strong>
                                <span>{getTenantContact(tenant)}</span>
                            </div>
                        </div>

                        <dl className="owner-rental-details-grid">
                            <div>
                                <dt>Username</dt>
                                <dd>{tenant.username ? `@${tenant.username}` : 'Not provided'}</dd>
                            </div>
                            <div>
                                <dt>Email</dt>
                                <dd>{tenant.email || 'Not provided'}</dd>
                            </div>
                            <div>
                                <dt>Tenant ID</dt>
                                <dd>{tenant.id ?? 'Not provided'}</dd>
                            </div>
                        </dl>
                    </section>

                    <section className="owner-rental-details-panel">
                        <div className="owner-rental-details-panel-header">
                            <h2>Rental terms</h2>
                        </div>

                        <dl className="owner-rental-details-grid">
                            <div>
                                <dt>Lease starts</dt>
                                <dd>{formatDate(rental.start_date)}</dd>
                            </div>
                            <div>
                                <dt>Lease ends</dt>
                                <dd>{formatDate(rental.end_date)}</dd>
                            </div>
                            <div>
                                <dt>Duration</dt>
                                <dd>{getDurationLabel(rental.duration_months)}</dd>
                            </div>
                            <div>
                                <dt>Monthly rent</dt>
                                <dd>{formatCurrency(rental.monthly_rent)}</dd>
                            </div>
                            <div>
                                <dt>Security deposit</dt>
                                <dd>{formatCurrency(rental.security_deposit)}</dd>
                            </div>
                            <div>
                                <dt>Initial amount</dt>
                                <dd>{formatCurrency(initialAmount)}</dd>
                            </div>
                        </dl>
                    </section>

                    <section className="owner-rental-details-panel">
                        <div className="owner-rental-details-panel-header">
                            <h2>Payment information</h2>
                            <Link to="/owner/payments">Open payments</Link>
                        </div>

                        {paymentError ? (
                            <p className="owner-rental-details-note">{paymentError}</p>
                        ) : payments.length === 0 ? (
                            <p className="owner-rental-details-note">
                                No payments have been recorded for this rental yet.
                            </p>
                        ) : (
                            <ul className="owner-rental-details-payments">
                                {payments.map((payment) => (
                                    <li className="owner-rental-details-payment" key={payment.id}>
                                        <div>
                                            <strong>{getPaymentTypeLabel(payment.payment_type)}</strong>
                                            <span>Due {formatDate(payment.due_date)}</span>
                                        </div>

                                        <div className="owner-rental-details-payment-meta">
                                            <strong>{formatCurrency(payment.amount)}</strong>
                                            <span
                                                className={`owner-rental-details-payment-status ${String(payment.status || 'unknown').toLowerCase()}`}
                                            >
                                                {getPaymentStatusLabel(payment.status)}
                                            </span>
                                        </div>

                                        <Link
                                            className="owner-rental-details-payment-link"
                                            to={`/owner/payments/${payment.id}`}
                                            aria-label={`View payment ${payment.id}`}
                                        >
                                            <ArrowUpRightIcon />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <section className="owner-rental-details-panel">
                        <div className="owner-rental-details-panel-header">
                            <h2>Status and history</h2>
                        </div>

                        <p className="owner-rental-details-note">{getStatusNote(rental)}</p>

                        <dl className="owner-rental-details-grid">
                            <div>
                                <dt>Current status</dt>
                                <dd><RentalStatusBadge rental={rental} /></dd>
                            </div>
                            <div>
                                <dt>Request submitted</dt>
                                <dd>{formatDateTime(rental.created_at)}</dd>
                            </div>
                            <div>
                                <dt>Last updated</dt>
                                <dd>{formatDateTime(rental.updated_at)}</dd>
                            </div>
                        </dl>
                    </section>
                </div>

                <aside className="owner-rental-details-side">
                    <section className="owner-rental-details-panel">
                        <div className="owner-rental-details-panel-header">
                            <h2>Office</h2>
                            <span className="owner-rental-details-panel-icon">
                                <OfficeDoorIcon />
                            </span>
                        </div>

                        <dl className="owner-rental-details-grid compact">
                            <div>
                                <dt>Office</dt>
                                <dd>{officeLabel}</dd>
                            </div>
                            <div>
                                <dt>Area</dt>
                                <dd>{office.area_sqft ? `${office.area_sqft} sq ft` : 'Not provided'}</dd>
                            </div>
                            <div>
                                <dt>Office status</dt>
                                <dd>
                                    {office.status
                                        ? `${String(office.status).charAt(0).toUpperCase()}${String(office.status).slice(1)}`
                                        : 'Not provided'}
                                </dd>
                            </div>
                        </dl>

                        {officePath && (
                            <Link className="owner-rental-details-action secondary" to={officePath}>
                                View office
                            </Link>
                        )}
                    </section>

                    <section className="owner-rental-details-panel">
                        <div className="owner-rental-details-panel-header">
                            <h2>Building</h2>
                            <span className="owner-rental-details-panel-icon">
                                <BuildingNavIcon />
                            </span>
                        </div>

                        <dl className="owner-rental-details-grid compact">
                            <div>
                                <dt>Building</dt>
                                <dd>{buildingName}</dd>
                            </div>
                            <div>
                                <dt>Location</dt>
                                <dd>{buildingLocation || 'Not provided'}</dd>
                            </div>
                        </dl>

                        {buildingPath && (
                            <Link className="owner-rental-details-action secondary" to={buildingPath}>
                                View building
                            </Link>
                        )}
                    </section>

                    <section className="owner-rental-details-panel">
                        <div className="owner-rental-details-panel-header">
                            <h2>Actions</h2>
                            <span className="owner-rental-details-panel-icon">
                                <PaymentCardIcon />
                            </span>
                        </div>

                        <div className="owner-rental-details-actions">
                            {isPending ? (
                                <>
                                    <button
                                        type="button"
                                        className="owner-rental-details-action primary"
                                        onClick={() => requestDecision('approve')}
                                        disabled={submitting}
                                    >
                                        Approve request
                                    </button>

                                    <button
                                        type="button"
                                        className="owner-rental-details-action danger"
                                        onClick={() => requestDecision('reject')}
                                        disabled={submitting}
                                    >
                                        Reject request
                                    </button>
                                </>
                            ) : (status === 'approved' || status === 'completed') ? (
                                <Link className="owner-rental-details-action primary" to="/owner/payments">
                                    Manage payments
                                </Link>
                            ) : null}

                            <Link className="owner-rental-details-action secondary" to="/owner/rentals">
                                Back to rentals
                            </Link>
                        </div>
                    </section>
                </aside>
            </div>

            <OwnerRentalDecisionDialog
                open={Boolean(decision)}
                action={decision?.action}
                tenantName={getTenantName(tenant) || 'this tenant'}
                officeLabel={officeLabel}
                error={decisionError}
                submitting={submitting}
                onCancel={closeDecision}
                onConfirm={confirmDecision}
            />
        </main>
    )
}

export default OwnerRentalDetails
