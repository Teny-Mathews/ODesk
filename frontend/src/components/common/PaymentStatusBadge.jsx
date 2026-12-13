import { paymentStatusLabel, paymentStatusTone } from '../../utils/format'

function PaymentStatusBadge({ status }) {
    const tone = paymentStatusTone(status)

    return (
        <span className={`s5-badge s5-badge-${tone}`}>
            {paymentStatusLabel(status)}
        </span>
    )
}

export default PaymentStatusBadge
