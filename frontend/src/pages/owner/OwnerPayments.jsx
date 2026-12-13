import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import api from '../../services/api'
import PaymentCard from '../../components/common/PaymentCard'
import { EmptyState, ErrorState, LoadingState } from '../../components/common/DataStates'
import {
    CheckCircleIcon,
    ClockIcon,
    CloseIcon,
    PaymentCardIcon,
    PlusIcon,
    RefreshIcon,
    SearchIcon,
} from '../../components/common/DashboardIcons'
import { formatCurrency, getTodayDate } from '../../utils/format'
import '../../styles/stage5.css'

const EMPTY_FORM = {
    rentalId: '',
    paymentType: 'rent',
    dueDate: '',
    status: 'pending',
    paidDate: '',
    paymentMethod: '',
    transactionId: '',
}

function OwnerPayments() {
    const [payments, setPayments] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')
    const [typeFilter, setTypeFilter] = useState('all')

    const [approvedRentals, setApprovedRentals] = useState([])
    const [rentalsLoading, setRentalsLoading] = useState(true)
    const [rentalsError, setRentalsError] = useState('')

    const [createOpen, setCreateOpen] = useState(false)
    const [creating, setCreating] = useState(false)
    const [createError, setCreateError] = useState('')
    const [createSuccess, setCreateSuccess] = useState('')
    const [form, setForm] = useState(EMPTY_FORM)

    const requestRef = useRef(0)
    const rentalsRequestRef = useRef(0)

    const fetchPayments = useCallback(async () => {
        const requestId = requestRef.current + 1
        requestRef.current = requestId

        setLoading(true)
        setError('')

        try {
            const response = await api.get('/payments/owner/')

            if (requestRef.current !== requestId) return

            const data = response.data
            setPayments(Array.isArray(data) ? data : data.results || [])
        } catch (err) {
            if (requestRef.current === requestId) {
                setError(
                    err.response?.data?.detail ||
                    'Unable to load payments. Please try again.'
                )
            }
        } finally {
            if (requestRef.current === requestId) {
                setLoading(false)
            }
        }
    }, [])

    const fetchApprovedRentals = useCallback(async () => {
        const requestId = rentalsRequestRef.current + 1
        rentalsRequestRef.current = requestId

        setRentalsLoading(true)
        setRentalsError('')

        try {
            const response = await api.get('/rentals/owner-requests/')

            if (rentalsRequestRef.current !== requestId) return

            const data = Array.isArray(response.data)
                ? response.data
                : response.data.results || []

            setApprovedRentals(
                data.filter((rental) => rental.status === 'approved')
            )
        } catch (err) {
            if (rentalsRequestRef.current === requestId) {
                setApprovedRentals([])
                setRentalsError(
                    err.response?.data?.error ||
                    err.response?.data?.detail ||
                    'Unable to load approved rentals for payment creation.'
                )
            }
        } finally {
            if (rentalsRequestRef.current === requestId) {
                setRentalsLoading(false)
            }
        }
    }, [])

    useEffect(() => {
        let active = true

        Promise.resolve().then(() => {
            if (!active) return

            fetchPayments()
            fetchApprovedRentals()
        })

        return () => {
            active = false
            requestRef.current += 1
            rentalsRequestRef.current += 1
        }
    }, [fetchPayments, fetchApprovedRentals])

    const today = getTodayDate()

    const selectedRental = approvedRentals.find(
        (rental) => String(rental.id) === String(form.rentalId)
    )

    const paymentAmount = selectedRental
        ? form.paymentType === 'rent'
            ? selectedRental.monthly_rent
            : selectedRental.security_deposit
        : ''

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

    const totals = useMemo(() => {
        const result = { paid: 0, pending: 0, overdue: 0 }

        payments.forEach((payment) => {
            const status = String(payment.status || '').toLowerCase()

            if (status === 'paid' || status === 'pending' || status === 'overdue') {
                result[status] += Number(payment.amount || 0)
            }
        })

        return result
    }, [payments])

    const filteredPayments = useMemo(() => {
        const query = search.trim().toLowerCase()

        return payments.filter((payment) => {
            const status = String(payment.status || '').toLowerCase()
            const matchesStatus = statusFilter === 'all' || status === statusFilter
            const matchesType =
                typeFilter === 'all' ||
                payment.payment_type === typeFilter

            if (!matchesStatus || !matchesType) return false
            if (!query) return true

            const rental = payment.rental_details || {}
            const tenant = rental.tenant_details || {}
            const office = rental.office_space_details || {}
            const building = office.building || {}

            const haystack = [
                payment.id,
                payment.payment_type,
                payment.status,
                payment.payment_method,
                payment.transaction_id,
                tenant.username,
                tenant.first_name,
                tenant.last_name,
                office.office_number,
                building.building_name,
            ]
                .join(' ')
                .toLowerCase()

            return haystack.includes(query)
        })
    }, [payments, search, statusFilter, typeFilter])

    const updateForm = (name, value) => {
        setForm((previous) => ({ ...previous, [name]: value }))
        setCreateError('')
        setCreateSuccess('')
    }

    const toggleCreateForm = () => {
        setCreateOpen((isOpen) => !isOpen)
        setCreateError('')
        setCreateSuccess('')
    }

    const handleCreatePayment = async (event) => {
        event.preventDefault()
        setCreateError('')
        setCreateSuccess('')

        if (!selectedRental || selectedRental.status !== 'approved') {
            setCreateError('Select an approved rental.')
            return
        }

        if (!form.dueDate) {
            setCreateError('Enter a payment due date.')
            return
        }

        if (form.status === 'paid' && (!form.paidDate || !form.paymentMethod)) {
            setCreateError('Paid payments require a paid date and payment method.')
            return
        }

        if (form.status === 'paid' && form.paidDate > today) {
            setCreateError('Paid date cannot be in the future.')
            return
        }

        if (form.status === 'overdue' && form.dueDate >= today) {
            setCreateError('An overdue payment must have a due date before today.')
            return
        }

        const duplicate = payments.some((payment) =>
            Number(payment.rental) === Number(selectedRental.id) &&
            payment.payment_type === form.paymentType &&
            (form.paymentType === 'security_deposit' || payment.due_date === form.dueDate)
        )

        if (duplicate) {
            setCreateError(
                form.paymentType === 'security_deposit'
                    ? 'A security deposit payment already exists for this rental.'
                    : 'A rent payment already exists for this due date.'
            )
            return
        }

        setCreating(true)

        try {
            const response = await api.post(
                `/payments/create/${selectedRental.id}/`,
                {
                    payment_type: form.paymentType,
                    amount: paymentAmount,
                    due_date: form.dueDate,
                    paid_date: form.status === 'paid' ? form.paidDate : null,
                    status: form.status,
                    payment_method: form.paymentMethod || null,
                    transaction_id: form.transactionId || null,
                }
            )

            await fetchPayments()
            setCreateSuccess(`Payment #${response.data.id} created successfully.`)
            setCreateOpen(false)
            setForm(EMPTY_FORM)
        } catch (err) {
            const data = err.response?.data
            setCreateError(
                data?.error ||
                data?.detail ||
                Object.values(data || {}).flat().join(' ') ||
                'Unable to create payment. Check the payment details and try again.'
            )
        } finally {
            setCreating(false)
        }
    }

    return (
        <div className="s5-page">
            <header className="s5-header">
                <div>
                    <span className="s5-eyebrow">Owner workspace</span>
                    <h1>Payments</h1>
                    <p>Track rent collections and security deposit payments.</p>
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

                    <button
                        type="button"
                        className="s5-btn s5-btn-primary"
                        onClick={toggleCreateForm}
                    >
                        {createOpen ? <CloseIcon /> : <PlusIcon />}
                        {createOpen ? 'Close form' : 'Create payment'}
                    </button>
                </div>
            </header>

            {createSuccess && (
                <div className="s5-alert" role="status">
                    <CheckCircleIcon />
                    <span>{createSuccess}</span>
                </div>
            )}

            {createError && !createOpen && (
                <div className="s5-alert s5-alert-error" role="alert">
                    <CloseIcon />
                    <span>{createError}</span>
                </div>
            )}

            {createOpen && (
                <form className="s5-form" onSubmit={handleCreatePayment}>
                    <h2>Create a payment</h2>
                    <p>Payments can only be added to your approved rentals.</p>

                    {createError && (
                        <div className="s5-alert s5-alert-error" role="alert">
                            <CloseIcon />
                            <span>{createError}</span>
                        </div>
                    )}

                    {rentalsError && (
                        <div className="s5-alert s5-alert-error" role="alert">
                            <CloseIcon />
                            <span>{rentalsError}</span>
                        </div>
                    )}

                    {!rentalsLoading && approvedRentals.length === 0 && (
                        <div className="s5-alert">
                            <ClockIcon />
                            <span>
                                You have no approved rentals yet. A payment can be
                                created once a rental request is approved.
                            </span>
                        </div>
                    )}

                    <div className="s5-form-grid">
                        <label className="s5-field s5-field-full">
                            Approved rental
                            <select
                                value={form.rentalId}
                                onChange={(event) => updateForm('rentalId', event.target.value)}
                                required
                                disabled={rentalsLoading}
                            >
                                <option value="">
                                    {rentalsLoading ? 'Loading approved rentals…' : 'Select a rental'}
                                </option>
                                {approvedRentals.map((rental) => {
                                    const tenant = rental.tenant_details || {}
                                    const office = rental.office_space_details || {}
                                    const building = office.building || {}
                                    const tenantName =
                                        `${tenant.first_name || ''} ${tenant.last_name || ''}`.trim() ||
                                        tenant.username ||
                                        `Tenant #${tenant.id || ''}`

                                    return (
                                        <option key={rental.id} value={rental.id}>
                                            {`Rental #${rental.id} · ${tenantName} · Office ${office.office_number || office.id} · ${building.building_name || 'Building'}`}
                                        </option>
                                    )
                                })}
                            </select>
                        </label>

                        {selectedRental && (
                            <div className="s5-locked-note s5-field-full">
                                <strong>{selectedRental.tenant_details?.username || 'Tenant'}</strong>
                                {' · '}
                                {selectedRental.office_space_details?.building?.building_name || 'Building'}
                                {' · '}
                                Office {selectedRental.office_space_details?.office_number || selectedRental.office_space}
                                <br />
                                Monthly rent {formatCurrency(selectedRental.monthly_rent)} · Deposit {formatCurrency(selectedRental.security_deposit)}
                            </div>
                        )}

                        <label className="s5-field">
                            Payment type
                            <select
                                value={form.paymentType}
                                onChange={(event) => updateForm('paymentType', event.target.value)}
                            >
                                <option value="rent">Monthly rent</option>
                                <option value="security_deposit">Security deposit</option>
                            </select>
                        </label>

                        <label className="s5-field">
                            Amount
                            <input value={paymentAmount ?? ''} readOnly placeholder="Select a rental" />
                            <small>Amount is set to the approved rental's exact rent or deposit.</small>
                        </label>

                        <label className="s5-field">
                            Due date
                            <input
                                type="date"
                                value={form.dueDate}
                                onChange={(event) => updateForm('dueDate', event.target.value)}
                                required
                            />
                        </label>

                        <label className="s5-field">
                            Status
                            <select
                                value={form.status}
                                onChange={(event) => updateForm('status', event.target.value)}
                            >
                                <option value="pending">Pending</option>
                                <option value="paid">Paid</option>
                                <option value="overdue">Overdue</option>
                            </select>
                        </label>

                        {form.status === 'paid' && (
                            <label className="s5-field">
                                Paid date
                                <input
                                    type="date"
                                    value={form.paidDate}
                                    max={today}
                                    onChange={(event) => updateForm('paidDate', event.target.value)}
                                    required
                                />
                            </label>
                        )}

                        <label className="s5-field">
                            Payment method {form.status === 'paid' ? '' : '(optional)'}
                            <select
                                value={form.paymentMethod}
                                onChange={(event) => updateForm('paymentMethod', event.target.value)}
                                required={form.status === 'paid'}
                            >
                                <option value="">Select a method</option>
                                <option value="upi">UPI</option>
                                <option value="cash">Cash</option>
                                <option value="bank_transfer">Bank transfer</option>
                                <option value="card">Card</option>
                            </select>
                        </label>

                        <label className="s5-field">
                            Transaction ID (optional)
                            <input
                                value={form.transactionId}
                                onChange={(event) => updateForm('transactionId', event.target.value)}
                                maxLength={100}
                            />
                        </label>
                    </div>

                    <div className="s5-form-actions">
                        <button
                            type="button"
                            className="s5-btn s5-btn-secondary"
                            onClick={() => setCreateOpen(false)}
                            disabled={creating}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="s5-btn s5-btn-primary"
                            disabled={creating || rentalsLoading || !selectedRental}
                        >
                            {creating ? 'Creating…' : 'Create payment'}
                        </button>
                    </div>
                </form>
            )}

            <div className="s5-stats">
                <div className="s5-stat">
                    <span className="s5-stat-icon"><PaymentCardIcon /></span>
                    <div>
                        <span>Total payments</span>
                        <strong>{counts.all}</strong>
                    </div>
                </div>

                <div className="s5-stat">
                    <span className="s5-stat-icon"><CheckCircleIcon /></span>
                    <div>
                        <span>Total collected</span>
                        <strong>{formatCurrency(totals.paid)}</strong>
                    </div>
                </div>

                <div className="s5-stat">
                    <span className="s5-stat-icon"><ClockIcon /></span>
                    <div>
                        <span>Pending amount</span>
                        <strong>{formatCurrency(totals.pending)}</strong>
                    </div>
                </div>

                <div className="s5-stat">
                    <span className="s5-stat-icon"><CloseIcon /></span>
                    <div>
                        <span>Overdue amount</span>
                        <strong>{formatCurrency(totals.overdue)}</strong>
                    </div>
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

                <div className="s5-toolbar">
                    <div className="s5-filter-group">
                        <label className="s5-search">
                            <SearchIcon />
                            <input
                                type="search"
                                className="s5-input"
                                placeholder="Search tenant, office, transaction…"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                aria-label="Search payments"
                            />
                        </label>

                        <label className="s5-select-field">
                            Status
                            <select
                                className="s5-select"
                                value={statusFilter}
                                onChange={(event) => setStatusFilter(event.target.value)}
                            >
                                <option value="all">All statuses</option>
                                <option value="pending">Pending</option>
                                <option value="paid">Paid</option>
                                <option value="overdue">Overdue</option>
                            </select>
                        </label>

                        <label className="s5-select-field">
                            Type
                            <select
                                className="s5-select"
                                value={typeFilter}
                                onChange={(event) => setTypeFilter(event.target.value)}
                            >
                                <option value="all">All types</option>
                                <option value="rent">Monthly rent</option>
                                <option value="security_deposit">Security deposit</option>
                            </select>
                        </label>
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
                        title="No payment records found"
                        message={
                            search || statusFilter !== 'all' || typeFilter !== 'all'
                                ? 'Try changing your search or filters.'
                                : 'Payments linked to your rentals will appear here.'
                        }
                    />
                ) : (
                    <div className="s5-list">
                        {filteredPayments.map((payment) => (
                            <PaymentCard
                                key={payment.id}
                                payment={payment}
                                showTenant
                                detailsTo={`/owner/payments/${payment.id}`}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

export default OwnerPayments
