import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import api from '../../services/api'
import { fetchRentedOfficeDetails } from '../../services/rentedOfficeDetails'
import { getMediaUrl } from '../../services/urls'
import './TenantRentalDetails.css'

function getList(data) {
    if (Array.isArray(data)) return data
    if (Array.isArray(data?.results)) return data.results
    if (Array.isArray(data?.payments)) return data.payments
    return []
}

function formatDate(value) {
    if (!value) return 'Not provided'
    const date = new Date(`${value}T00:00:00`)
    if (Number.isNaN(date.getTime())) return 'Not provided'
    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

function formatTimestamp(value) {
    if (!value) return 'Not provided'
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return 'Not provided'
    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Kolkata',
    })
}

function formatCurrency(value) {
    if (value == null || value === '') return 'Not provided'
    const amount = Number(value)
    return Number.isFinite(amount) ? `₹${amount.toLocaleString('en-IN')}` : 'Not provided'
}

function getStatus(rawStatus) {
    const raw = String(rawStatus || '').toLowerCase()
    const labels = {
        pending: 'Pending',
        approved: 'Approved',
        rejected: 'Rejected',
        cancelled: 'Cancelled',
        completed: 'Completed',
    }
    return { raw, label: labels[raw] || 'Unknown', className: labels[raw] ? raw : 'unknown' }
}

function getPaymentRentalId(payment) {
    const rental = payment?.rental
    if (rental && typeof rental === 'object') return rental.id
    return rental ?? payment?.rental_details?.id
}

function getPaymentType(type) {
    if (type === 'security_deposit') return 'Security deposit'
    if (type === 'rent') return 'Monthly rent'
    const label = String(type || 'Payment').replace(/_/g, ' ')
    return `${label.charAt(0).toUpperCase()}${label.slice(1)}`
}

function RentalProgress({ status }) {
    const decisionComplete = ['approved', 'rejected', 'cancelled', 'completed'].includes(status)
    const rentalComplete = status === 'completed'
    const rentalCurrent = status === 'approved' || rentalComplete
    const terminalAtDecision = status === 'rejected' || status === 'cancelled'

    return (
        <ol className="tenant-rental-progress" aria-label="Rental request progress">
            <li className="complete">
                <span className="tenant-rental-progress-marker">1</span>
                <div><strong>Request submitted</strong><span>Your request is recorded.</span></div>
            </li>
            <li className={decisionComplete ? 'complete' : 'current'}>
                <span className="tenant-rental-progress-marker">2</span>
                <div>
                    <strong>{terminalAtDecision ? getStatus(status).label : 'Owner decision'}</strong>
                    <span>
                        {status === 'pending'
                            ? 'Awaiting a decision.'
                            : status === 'cancelled'
                                ? 'Request cancelled.'
                                : status === 'rejected'
                                    ? 'Request rejected.'
                                    : 'Request decision recorded.'}
                    </span>
                </div>
            </li>
            {!terminalAtDecision && (
                <li className={rentalComplete ? 'complete' : rentalCurrent ? 'current' : ''}>
                    <span className="tenant-rental-progress-marker">3</span>
                    <div>
                        <strong>{rentalComplete ? 'Rental completed' : 'Lease period'}</strong>
                        <span>
                            {rentalComplete
                                ? 'This rental is marked completed.'
                                : rentalCurrent
                                    ? 'The rental is approved.'
                                    : 'Shown after approval.'}
                        </span>
                    </div>
                </li>
            )}
        </ol>
    )
}

function TenantRentalDetails() {
    const { id } = useParams()
    const location = useLocation()
    const [rental, setRental] = useState(location.state?.rental || null)
    const [payments, setPayments] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [paymentError, setPaymentError] = useState('')
    const [actionError, setActionError] = useState('')
    const [cancelling, setCancelling] = useState(false)
    const [failedImage, setFailedImage] = useState('')
    const requestIdRef = useRef(0)

    const fetchDetails = useCallback(async () => {
        const requestId = requestIdRef.current + 1
        requestIdRef.current = requestId

        setLoading(true)
        setError('')
        setPaymentError('')

        const [rentalResult, paymentResult] = await Promise.allSettled([
            api.get('/rentals/myrentals/'),
            api.get('/payments/tenant/'),
        ])

        if (requestId !== requestIdRef.current) return

        if (rentalResult.status === 'fulfilled') {
            const found = getList(rentalResult.value.data).find(
                (item) => String(item.id) === String(id)
            )
            let rentalWithOffice = found
            const stateRental = location.state?.rental
            if (
                rentalWithOffice &&
                String(stateRental?.id) === String(id) &&
                !rentalWithOffice.office_space_details?.images?.length &&
                stateRental.office_space_details?.images?.length
            ) {
                rentalWithOffice = {
                    ...rentalWithOffice,
                    office_space_details: {
                        ...rentalWithOffice.office_space_details,
                        images: stateRental.office_space_details.images,
                    },
                }
            }

            if (
                rentalWithOffice &&
                String(rentalWithOffice.status || '').toLowerCase() === 'approved' &&
                !rentalWithOffice.office_space_details?.images?.length &&
                rentalWithOffice.office_space
            ) {
                try {
                    const officeDetails = await fetchRentedOfficeDetails(
                        rentalWithOffice.office_space
                    )
                    if (requestId !== requestIdRef.current) return
                    if (officeDetails) {
                        rentalWithOffice = {
                            ...rentalWithOffice,
                            office_space_details: officeDetails,
                        }
                    }
                } catch {
                    // Rental details remain available when office media cannot be loaded.
                }
            }

            if (requestId !== requestIdRef.current) return
            setRental(rentalWithOffice || null)
            if (!found) setError('This rental could not be found for your account.')
        } else {
            setError(
                rentalResult.reason.response?.data?.detail ||
                'Rental details could not be refreshed.'
            )
        }

        if (paymentResult.status === 'fulfilled') {
            const paymentList = getList(paymentResult.value.data)
            setPayments(paymentList.filter(
                (payment) => String(getPaymentRentalId(payment)) === String(id)
            ))
        } else {
            setPaymentError('Payment records are temporarily unavailable.')
        }

        setLoading(false)
    }, [id, location.state])

    useEffect(() => {
        Promise.resolve().then(fetchDetails)

        return () => {
            // Invalidate in-flight requests so their results are discarded.
            requestIdRef.current += 1
        }
    }, [fetchDetails])

    const handleCancel = async () => {
        if (String(rental?.status || '').toLowerCase() !== 'pending') return
        if (!window.confirm('Cancel this pending rental request?')) return

        setCancelling(true)
        setActionError('')
        try {
            await api.post(`/rentals/my-rentals/${rental.id}/cancel/`)
            setRental((current) => ({ ...current, status: 'cancelled' }))
        } catch (requestError) {
            setActionError(
                requestError.response?.data?.error ||
                requestError.response?.data?.detail ||
                'The rental request could not be cancelled.'
            )
        } finally {
            setCancelling(false)
        }
    }

    if (loading && !rental) {
        return (
            <main className="tenant-rental-details-page">
                <div className="tenant-rental-details-state" role="status">
                    <span className="tenant-rental-details-spinner" aria-hidden="true"></span>
                    <p>Loading rental details…</p>
                </div>
            </main>
        )
    }

    if (!rental) {
        return (
            <main className="tenant-rental-details-page">
                <div className="tenant-rental-details-state" role="alert">
                    <h2>Rental details unavailable</h2>
                    <p>{error || 'This rental may no longer be available.'}</p>
                    <Link to="/tenant/my-rentals">Back to My Rentals</Link>
                </div>
            </main>
        )
    }

    const office = rental.office_space_details || {}
    const building = office.building || {}
    const status = getStatus(rental.status)
    const officeId = office.id || rental.office_space
    const officeImage = getMediaUrl(
        office.images?.[0]?.image || office.images?.[0]?.image_url || office.images?.[0]?.url || office.images?.[0]
    )
    const showOfficeImage = Boolean(officeImage) && failedImage !== officeImage
    const buildingLocation = [building.address, building.city, building.district, building.state, building.pincode]
        .filter(Boolean)
        .join(', ')
    const duration = Number(rental.duration_months)
    const durationLabel = Number.isFinite(duration) && duration > 0
        ? `${duration} ${duration === 1 ? 'month' : 'months'}`
        : 'Not provided'

    return (
        <main className="tenant-rental-details-page">
            <header className="tenant-rental-details-page-header">
                <div>
                    <Link className="tenant-rental-details-back" to="/tenant/my-rentals">
                        <i className="bi bi-arrow-left" aria-hidden="true"></i> My Rentals
                    </Link>
                    <span className="tenant-rental-details-eyebrow">RENTAL #{rental.id}</span>
                    <h1>Rental details</h1>
                    <p>Review your request, lease information, and related payments.</p>
                </div>
                <span className={`tenant-rental-details-status ${status.className}`}>{status.label}</span>
            </header>

            {(error || actionError) && (
                <div className="tenant-rental-details-error" role="alert">
                    {actionError || error}
                </div>
            )}

            <section className="tenant-rental-details-hero">
                <div className="tenant-rental-details-image">
                    {showOfficeImage ? (
                        <img
                            src={officeImage}
                            alt={office.office_number ? `Office ${office.office_number}` : 'Rental office'}
                            onError={() => setFailedImage(officeImage)}
                        />
                    ) : null}
                    <div className="tenant-rental-details-image-placeholder" hidden={showOfficeImage}>
                        <i className="bi bi-building" aria-hidden="true"></i>
                        <span>Office image unavailable</span>
                    </div>
                </div>
                <div className="tenant-rental-details-property">
                    <span className="tenant-rental-details-eyebrow">OFFICE SPACE</span>
                    <h2>{office.office_number ? `Office ${office.office_number}` : `Office #${officeId || '—'}`}</h2>
                    <h3>{building.building_name || 'Building details unavailable'}</h3>
                    <p><i className="bi bi-geo-alt" aria-hidden="true"></i> {buildingLocation || 'Location not provided'}</p>
                    <div className="tenant-rental-detail-links">
                        {officeId && <Link to={`/tenant/offices/${officeId}`}>View office</Link>}
                        {building.id && <Link to={`/tenant/buildings/${building.id}`}>View building</Link>}
                    </div>
                </div>
            </section>

            <div className="tenant-rental-details-columns">
                <div className="tenant-rental-details-main-column">
                    <section className="tenant-rental-detail-panel">
                        <div className="tenant-rental-detail-panel-heading">
                            <div><span>LEASE</span><h2>Rental information</h2></div>
                            {status.raw === 'pending' && (
                                <button type="button" onClick={handleCancel} disabled={cancelling}>
                                    {cancelling ? 'Cancelling…' : 'Cancel request'}
                                </button>
                            )}
                        </div>
                        <div className="tenant-rental-detail-grid">
                            <div><span>Rental status</span><strong>{status.label}</strong></div>
                            <div><span>Start date</span><strong>{formatDate(rental.start_date)}</strong></div>
                            <div><span>End date</span><strong>{formatDate(rental.end_date)}</strong></div>
                            <div><span>Duration</span><strong>{durationLabel}</strong></div>
                            <div><span>Monthly rent</span><strong>{formatCurrency(rental.monthly_rent)}</strong></div>
                            <div><span>Security deposit</span><strong>{formatCurrency(rental.security_deposit)}</strong></div>
                            <div><span>Request submitted</span><strong>{formatTimestamp(rental.created_at)}</strong></div>
                            <div><span>Last updated</span><strong>{formatTimestamp(rental.updated_at)}</strong></div>
                        </div>
                    </section>

                    <section className="tenant-rental-detail-panel">
                        <div className="tenant-rental-detail-panel-heading">
                            <div><span>PAYMENTS</span><h2>Payment information</h2></div>
                            <Link to="/tenant/payments">All payments</Link>
                        </div>
                        {paymentError ? (
                            <p className="tenant-rental-payment-message">{paymentError} <Link to="/tenant/payments">Open payments</Link></p>
                        ) : payments.length === 0 ? (
                            <p className="tenant-rental-payment-message">No payment records are available for this rental.</p>
                        ) : (
                            <div className="tenant-rental-payment-list">
                                {payments.map((payment) => (
                                    <Link className="tenant-rental-payment-row" key={payment.id} to={`/tenant/payments/${payment.id}`} state={{ payment }}>
                                        <span className="tenant-rental-payment-icon"><i className="bi bi-receipt" aria-hidden="true"></i></span>
                                        <span className="tenant-rental-payment-description">
                                            <strong>{getPaymentType(payment.payment_type)}</strong>
                                            <small>Due {formatDate(payment.due_date)}</small>
                                        </span>
                                        <strong className="tenant-rental-payment-amount">{formatCurrency(payment.amount)}</strong>
                                        <span className={`tenant-rental-payment-status ${String(payment.status || '').toLowerCase()}`}>
                                            {String(payment.status || 'Unknown')}
                                        </span>
                                        <i className="bi bi-arrow-right" aria-hidden="true"></i>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </section>
                </div>

                <aside className="tenant-rental-detail-panel tenant-rental-progress-panel">
                    <span className="tenant-rental-details-eyebrow">REQUEST STATUS</span>
                    <h2>Rental progress</h2>
                    <RentalProgress status={status.raw} />
                </aside>
            </div>
        </main>
    )
}

export default TenantRentalDetails
