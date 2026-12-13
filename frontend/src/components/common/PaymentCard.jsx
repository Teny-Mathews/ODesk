import { Link } from 'react-router-dom'
import { PaymentCardIcon } from './DashboardIcons'
import PaymentStatusBadge from './PaymentStatusBadge'
import {
    formatCurrency,
    formatDate,
    getRentalProperty,
    paymentMethodLabel,
    paymentTypeLabel,
} from '../../utils/format'

function PaymentCard({ payment, showTenant = false, detailsTo }) {
    const property = getRentalProperty(payment.rental_details)

    return (
        <article className="s5-payment">
            <header className="s5-payment-head">
                <div className="s5-payment-title">
                    <span className="s5-payment-icon">
                        <PaymentCardIcon />
                    </span>
                    <div>
                        <h3>{paymentTypeLabel(payment.payment_type)}</h3>
                        <span className="s5-muted">
                            Payment #{payment.id}
                            {property.rentalId ? ` · Rental #${property.rentalId}` : ''}
                        </span>
                    </div>
                </div>

                <PaymentStatusBadge status={payment.status} />
            </header>

            <div className="s5-payment-amount">
                {formatCurrency(payment.amount, 2)}
            </div>

            <dl className="s5-payment-grid">
                {showTenant && (
                    <div>
                        <dt>Tenant</dt>
                        <dd>{property.tenantName}</dd>
                    </div>
                )}

                <div>
                    <dt>Office</dt>
                    <dd>{property.officeLabel}</dd>
                </div>

                <div>
                    <dt>Building</dt>
                    <dd>{property.buildingName || '—'}</dd>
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
                    <dt>Method</dt>
                    <dd>{paymentMethodLabel(payment.payment_method)}</dd>
                </div>
            </dl>

            {payment.transaction_id && (
                <div className="s5-payment-transaction">
                    <span>Transaction ID</span>
                    <strong>{payment.transaction_id}</strong>
                </div>
            )}

            {detailsTo && (
                <div className="s5-payment-actions">
                    <Link className="s5-btn s5-btn-secondary" to={detailsTo}>
                        View details
                    </Link>
                </div>
            )}
        </article>
    )
}

export default PaymentCard
