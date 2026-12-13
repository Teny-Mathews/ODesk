import { getOwnerRentalStatus } from '../../utils/ownerRentals'
import './RentalStatusBadge.css'

function RentalStatusBadge({ rental }) {
    const status = getOwnerRentalStatus(rental)

    return (
        <span className={`owner-rental-status-badge ${status.className}`}>
            {status.label}
        </span>
    )
}

export default RentalStatusBadge
