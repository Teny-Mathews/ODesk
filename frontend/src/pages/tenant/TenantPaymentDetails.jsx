import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../../services/api'
import PaymentStatusBadge from '../../components/common/PaymentStatusBadge'
import { ErrorState, LoadingState } from '../../components/common/DataStates'
import { getRentalPresentation } from '../../utils/rentalPresentation'
import {
    formatCurrency,
    formatDate,
    formatDateTime,
    getRentalProperty,
    paymentMethodLabel,
    paymentTypeLabel,
} from '../../utils/format'
import '../../styles/stage5.css'

function TenantPaymentDetails() {
    const { id } = useParams()

    const [payment, setPayment] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [reloadKey, setReloadKey] = useState(0)

    const requestRef = useRef(0)

    useEffect(() => {
        let active = true
        const requestId = requestRef.current + 1
        requestRef.current = requestId

        Promise.resolve().then(async () => {
            if (!active) return

            setLoading(true)
            setError('')

            try {
                const response = await api.get('/payments/tenant/')

                if (!active || requestRef.current !== requestId) return

                const data = response.data
                const payments = Array.isArray(data)
                    ? data
                    : data.results || data.payments || []
                const foundPayment = payments.find(
                    (item) => String(item.id) === String(id)
                )

                setPayment(foundPayment || null)
                setError(foundPayment ? '' : 'Payment not found.')
            } catch {
                if (active && requestRef.current === requestId) {
                    setError('Unable to load payment details.')
                }
            } finally {
                if (active && requestRef.current === requestId) {
                    setLoading(false)
                }
            }
        })

        return () => {
            active = false
            requestRef.current += 1
        }
    }, [id, reloadKey])

    if (loading && !payment) {
        return (
            <div className="s5-detail-page">
                <div className="s5-panel">
                    <LoadingState label="Loading payment details…" />
                </div>
            </div>
        )
    }

    if (!payment) {
        return (
            <div className="s5-detail-page">
                <div className="s5-panel">
                    <ErrorState
                        title="Payment details unavailable"
                        message={error || 'This payment may not belong to your account.'}
                        onRetry={() => setReloadKey((key) => key + 1)}
                        retryLabel="Reload page"
                    />
                    <div className="s5-detail-footer">
                        <Link className="s5-btn s5-btn-secondary" to="/tenant/payments">
                            Back to my payments
                        </Link>
                    </div>
                </div>
            </div>
        )
    }

    const property = getRentalProperty(payment.rental_details)
    const rental = property.rental
    const rentalPresentation = getRentalPresentation(rental, 'Active')

    return (
        <div className="s5-detail-page">
            <div className="s5-back-row">
                <Link className="s5-btn s5-btn-secondary" to="/tenant/payments">
                    ← Back to my payments
                </Link>
                <PaymentStatusBadge status={payment.status} />
            </div>

            <header className="s5-header">
                <div>
                    <span className="s5-eyebrow">Tenant workspace</span>
                    <h1>Payment #{payment.id}</h1>
                    <p>Complete information about your payment record.</p>
                </div>
            </header>

            <div className="s5-detail-card">
                <div className="s5-detail-summary">
                    <div>
                        <h2>{formatCurrency(payment.amount, 2)}</h2>
                        <p>{paymentTypeLabel(payment.payment_type)}</p>
                    </div>
                    <PaymentStatusBadge status={payment.status} />
                </div>

                <section className="s5-detail-section">
                    <h2>Payment information</h2>
                    <dl className="s5-detail-grid">
                        <div>
                            <dt>Payment ID</dt>
                            <dd>#{payment.id}</dd>
                        </div>
                        <div>
                            <dt>Payment type</dt>
                            <dd>{paymentTypeLabel(payment.payment_type)}</dd>
                        </div>
                        <div>
                            <dt>Status</dt>
                            <dd><PaymentStatusBadge status={payment.status} /></dd>
                        </div>
                        <div>
                            <dt>Rental ID</dt>
                            <dd>{property.rentalId ? `#${property.rentalId}` : '—'}</dd>
                        </div>
                    </dl>
                </section>

                <section className="s5-detail-section">
                    <h2>Rental & property</h2>
                    <dl className="s5-detail-grid">
                        <div>
                            <dt>Office</dt>
                            <dd>{property.officeLabel}</dd>
                        </div>
                        <div>
                            <dt>Building</dt>
                            <dd>{property.buildingName || '—'}</dd>
                        </div>
                        <div>
                            <dt>Location</dt>
                            <dd>{property.location || '—'}</dd>
                        </div>
                        <div>
                            <dt>Rental status</dt>
                            <dd>{rentalPresentation.label}</dd>
                        </div>
                        <div>
                            <dt>Rental period</dt>
                            <dd>
                                {formatDate(rental.start_date)}
                                {rental.end_date ? ` – ${formatDate(rental.end_date)}` : ''}
                            </dd>
                        </div>
                    </dl>
                </section>

                <section className="s5-detail-section">
                    <h2>Payment dates</h2>
                    <dl className="s5-detail-grid">
                        <div>
                            <dt>Due date</dt>
                            <dd>{formatDate(payment.due_date)}</dd>
                        </div>
                        <div>
                            <dt>Paid date</dt>
                            <dd>{formatDate(payment.paid_date)}</dd>
                        </div>
                        <div>
                            <dt>Record created</dt>
                            <dd>{formatDateTime(payment.created_at)}</dd>
                        </div>
                        <div>
                            <dt>Last updated</dt>
                            <dd>{formatDateTime(payment.updated_at)}</dd>
                        </div>
                    </dl>
                </section>

                <section className="s5-detail-section">
                    <h2>Transaction information</h2>
                    <dl className="s5-detail-grid">
                        <div>
                            <dt>Payment method</dt>
                            <dd>{paymentMethodLabel(payment.payment_method)}</dd>
                        </div>
                        <div>
                            <dt>Transaction ID</dt>
                            <dd>{payment.transaction_id || '—'}</dd>
                        </div>
                    </dl>
                </section>

                <div className="s5-detail-footer">
                    <Link className="s5-btn s5-btn-secondary" to="/tenant/payments">
                        Back to my payments
                    </Link>
                </div>
            </div>
        </div>
    )
}

export default TenantPaymentDetails
