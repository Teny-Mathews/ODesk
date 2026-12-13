import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../../services/api'
import PaymentStatusBadge from '../../components/common/PaymentStatusBadge'
import { ErrorState, LoadingState } from '../../components/common/DataStates'
import { CheckCircleIcon, CloseIcon } from '../../components/common/DashboardIcons'
import {
    formatCurrency,
    formatDate,
    formatDateTime,
    getRentalProperty,
    getTodayDate,
    paymentMethodLabel,
    paymentTypeLabel,
} from '../../utils/format'
import '../../styles/stage5.css'

const EMPTY_FORM = {
    payment_type: 'rent',
    due_date: '',
    status: 'pending',
    paid_date: '',
    payment_method: '',
    transaction_id: '',
}

function formFromPayment(payment) {
    return {
        payment_type: payment.payment_type || 'rent',
        due_date: payment.due_date || '',
        status: payment.status || 'pending',
        paid_date: payment.paid_date || '',
        payment_method: payment.payment_method || '',
        transaction_id: payment.transaction_id || '',
    }
}

function OwnerPaymentDetails() {
    const { id } = useParams()

    const [payment, setPayment] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [reloadKey, setReloadKey] = useState(0)
    const [updateError, setUpdateError] = useState('')
    const [updateSuccess, setUpdateSuccess] = useState('')
    const [saving, setSaving] = useState(false)
    const [formData, setFormData] = useState(EMPTY_FORM)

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
                const response = await api.get('/payments/owner/')

                if (!active || requestRef.current !== requestId) return

                const data = response.data
                const payments = Array.isArray(data)
                    ? data
                    : data.results || []
                const foundPayment = payments.find(
                    (item) => String(item.id) === String(id)
                )

                setPayment(foundPayment || null)
                setFormData(foundPayment ? formFromPayment(foundPayment) : EMPTY_FORM)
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

    const today = getTodayDate()

    const handleFormChange = (event) => {
        setFormData((previous) => ({
            ...previous,
            [event.target.name]: event.target.value,
        }))
        setUpdateError('')
        setUpdateSuccess('')
    }

    const handleUpdatePayment = async (event) => {
        event.preventDefault()
        setUpdateError('')
        setUpdateSuccess('')

        if (!payment || payment.status === 'paid') return

        if (!formData.due_date) {
            setUpdateError('Enter a payment due date.')
            return
        }

        if (formData.status === 'paid' && (!formData.paid_date || !formData.payment_method)) {
            setUpdateError('Paid payments require a paid date and payment method.')
            return
        }

        if (formData.status === 'paid' && formData.paid_date > today) {
            setUpdateError('Paid date cannot be in the future.')
            return
        }

        if (formData.status === 'overdue' && formData.due_date >= today) {
            setUpdateError('An overdue payment must have a due date before today.')
            return
        }

        setSaving(true)

        try {
            const rental = payment.rental_details || {}
            const amount = formData.payment_type === 'rent'
                ? rental.monthly_rent
                : rental.security_deposit

            const response = await api.patch(`/payments/update/${payment.id}/`, {
                payment_type: formData.payment_type,
                amount,
                due_date: formData.due_date,
                status: formData.status,
                paid_date: formData.status === 'paid' ? formData.paid_date : null,
                payment_method: formData.payment_method || null,
                transaction_id: formData.transaction_id || null,
            })

            const updatedPayment = response.data
            setPayment(updatedPayment)
            setFormData(formFromPayment(updatedPayment))
            setUpdateSuccess('Payment information updated successfully.')
        } catch (err) {
            const data = err.response?.data
            setUpdateError(
                data?.error ||
                data?.detail ||
                Object.values(data || {}).flat().join(' ') ||
                'Unable to update payment. Check the payment details and try again.'
            )
        } finally {
            setSaving(false)
        }
    }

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
                        <Link className="s5-btn s5-btn-secondary" to="/owner/payments">
                            Back to payments
                        </Link>
                    </div>
                </div>
            </div>
        )
    }

    const property = getRentalProperty(payment.rental_details)
    const rental = property.rental
    const tenant = property.tenant
    const office = property.office
    const building = property.building

    return (
        <div className="s5-detail-page">
            <div className="s5-back-row">
                <Link className="s5-btn s5-btn-secondary" to="/owner/payments">
                    ← Back to payments
                </Link>
                <PaymentStatusBadge status={payment.status} />
            </div>

            <header className="s5-header">
                <div>
                    <span className="s5-eyebrow">Owner workspace</span>
                    <h1>Payment #{payment.id}</h1>
                    <p>Complete payment and rental information.</p>
                </div>
            </header>

            <div className="s5-detail-card">
                <div className="s5-detail-summary">
                    <div>
                        <h2>{formatCurrency(payment.amount)}</h2>
                        <p>{paymentTypeLabel(payment.payment_type)}</p>
                    </div>
                    <PaymentStatusBadge status={payment.status} />
                </div>

                <section className="s5-detail-section">
                    <h2>Payment information</h2>
                    <dl className="s5-detail-grid">
                        <div>
                            <dt>Payment type</dt>
                            <dd>{paymentTypeLabel(payment.payment_type)}</dd>
                        </div>
                        <div>
                            <dt>Amount</dt>
                            <dd>{formatCurrency(payment.amount)}</dd>
                        </div>
                        <div>
                            <dt>Status</dt>
                            <dd><PaymentStatusBadge status={payment.status} /></dd>
                        </div>
                        <div>
                            <dt>Payment method</dt>
                            <dd>{paymentMethodLabel(payment.payment_method)}</dd>
                        </div>
                        <div>
                            <dt>Due date</dt>
                            <dd>{formatDate(payment.due_date)}</dd>
                        </div>
                        <div>
                            <dt>Paid date</dt>
                            <dd>{formatDate(payment.paid_date)}</dd>
                        </div>
                        <div>
                            <dt>Transaction ID</dt>
                            <dd>{payment.transaction_id || '—'}</dd>
                        </div>
                    </dl>
                </section>

                <section className="s5-detail-section">
                    <h2>Update payment</h2>

                    {updateError && (
                        <div className="s5-alert s5-alert-error" role="alert">
                            <CloseIcon />
                            <span>{updateError}</span>
                        </div>
                    )}

                    {updateSuccess && (
                        <div className="s5-alert" role="status">
                            <CheckCircleIcon />
                            <span>{updateSuccess}</span>
                        </div>
                    )}

                    {payment.status === 'paid' ? (
                        <p className="s5-locked-note">
                            Paid payment records cannot be modified.
                        </p>
                    ) : (
                        <form className="s5-form" onSubmit={handleUpdatePayment}>
                            <div className="s5-form-grid">
                                <label className="s5-field">
                                    Payment type
                                    <select
                                        name="payment_type"
                                        value={formData.payment_type}
                                        onChange={handleFormChange}
                                        disabled={saving}
                                    >
                                        <option value="rent">Monthly rent</option>
                                        <option value="security_deposit">Security deposit</option>
                                    </select>
                                </label>

                                <label className="s5-field">
                                    Amount
                                    <input
                                        value={
                                            formData.payment_type === 'rent'
                                                ? rental.monthly_rent || ''
                                                : rental.security_deposit || ''
                                        }
                                        readOnly
                                    />
                                    <small>Must match the selected rent or deposit amount.</small>
                                </label>

                                <label className="s5-field">
                                    Due date
                                    <input
                                        type="date"
                                        name="due_date"
                                        value={formData.due_date}
                                        onChange={handleFormChange}
                                        required
                                        disabled={saving}
                                    />
                                </label>

                                <label className="s5-field">
                                    Status
                                    <select
                                        name="status"
                                        value={formData.status}
                                        onChange={handleFormChange}
                                        disabled={saving}
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="paid">Paid</option>
                                        <option value="overdue">Overdue</option>
                                    </select>
                                </label>

                                {formData.status === 'paid' && (
                                    <label className="s5-field">
                                        Paid date
                                        <input
                                            type="date"
                                            name="paid_date"
                                            value={formData.paid_date}
                                            max={today}
                                            onChange={handleFormChange}
                                            required
                                            disabled={saving}
                                        />
                                    </label>
                                )}

                                <label className="s5-field">
                                    Payment method {formData.status === 'paid' ? '' : '(optional)'}
                                    <select
                                        name="payment_method"
                                        value={formData.payment_method}
                                        onChange={handleFormChange}
                                        required={formData.status === 'paid'}
                                        disabled={saving}
                                    >
                                        <option value="">Select a method</option>
                                        <option value="upi">UPI</option>
                                        <option value="cash">Cash</option>
                                        <option value="bank_transfer">Bank transfer</option>
                                        <option value="card">Card</option>
                                    </select>
                                </label>

                                <label className="s5-field">
                                    Transaction ID
                                    <input
                                        name="transaction_id"
                                        value={formData.transaction_id}
                                        onChange={handleFormChange}
                                        maxLength={100}
                                        disabled={saving}
                                    />
                                </label>
                            </div>

                            <div className="s5-form-actions">
                                <button
                                    type="submit"
                                    className="s5-btn s5-btn-primary"
                                    disabled={saving}
                                >
                                    {saving ? 'Saving…' : 'Save payment changes'}
                                </button>
                            </div>
                        </form>
                    )}
                </section>

                <section className="s5-detail-section">
                    <h2>Tenant information</h2>
                    <dl className="s5-detail-grid">
                        <div>
                            <dt>Tenant name</dt>
                            <dd>{property.tenantName}</dd>
                        </div>
                        <div>
                            <dt>Username</dt>
                            <dd>{tenant.username || '—'}</dd>
                        </div>
                        <div>
                            <dt>Tenant ID</dt>
                            <dd>{tenant.id ?? '—'}</dd>
                        </div>
                        <div>
                            <dt>Email</dt>
                            <dd>{tenant.email || '—'}</dd>
                        </div>
                    </dl>
                </section>

                <section className="s5-detail-section">
                    <h2>Rental & property</h2>
                    <dl className="s5-detail-grid">
                        <div>
                            <dt>Rental ID</dt>
                            <dd>{rental.id ? `#${rental.id}` : '—'}</dd>
                        </div>
                        <div>
                            <dt>Office number</dt>
                            <dd>{office.office_number || '—'}</dd>
                        </div>
                        <div>
                            <dt>Office ID</dt>
                            <dd>{office.id ?? '—'}</dd>
                        </div>
                        <div>
                            <dt>Building name</dt>
                            <dd>{building.building_name || '—'}</dd>
                        </div>
                        <div>
                            <dt>Building ID</dt>
                            <dd>{building.id ?? '—'}</dd>
                        </div>
                        <div>
                            <dt>Rental start date</dt>
                            <dd>{formatDate(rental.start_date)}</dd>
                        </div>
                        <div>
                            <dt>Rental duration</dt>
                            <dd>{rental.duration_months ? `${rental.duration_months} months` : '—'}</dd>
                        </div>
                        <div>
                            <dt>Monthly rental amount</dt>
                            <dd>{formatCurrency(rental.monthly_rent)}</dd>
                        </div>
                        <div>
                            <dt>Security deposit</dt>
                            <dd>{formatCurrency(rental.security_deposit)}</dd>
                        </div>
                    </dl>
                </section>

                <section className="s5-detail-section">
                    <h2>Payment timeline</h2>
                    <dl className="s5-detail-grid">
                        <div>
                            <dt>Payment due date</dt>
                            <dd>{formatDate(payment.due_date)}</dd>
                        </div>
                        <div>
                            <dt>Payment completed</dt>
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

                <div className="s5-detail-footer">
                    <Link className="s5-btn s5-btn-secondary" to="/owner/payments">
                        Back to payments
                    </Link>
                </div>
            </div>
        </div>
    )
}

export default OwnerPaymentDetails
