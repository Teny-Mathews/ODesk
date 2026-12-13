import { Link } from 'react-router-dom'
import { ArrowRightIcon } from '../common/DashboardIcons'
import {
    formatCurrency,
    formatDate,
    formatDateTime,
    getBuildingLocation,
    getDurationLabel,
    getOfficeLabel,
    getTenantContact,
    getTenantInitial,
    getTenantName,
} from '../../utils/ownerRentals'
import RentalStatusBadge from './RentalStatusBadge'
import './OwnerRentalCard.css'

function OwnerRentalCard({ rental, busyAction = '', onApprove, onReject }) {
    const tenant = rental?.tenant_details || {}
    const office = rental?.office_space_details || {}
    const building = office.building || {}
    const status = String(rental?.status || '').toLowerCase()

    const tenantName = getTenantName(tenant) || `Tenant #${tenant.id || rental?.tenant || '—'}`
    const officeLabel = getOfficeLabel(office, rental)
    const buildingName = building.building_name || 'Building details unavailable'
    const location = getBuildingLocation(building)
    const detailPath = `/owner/rentals/${rental.id}`
    const officePath = office.id && building.id
        ? `/owner/buildings/${building.id}/offices/${office.id}`
        : ''
    const buildingPath = building.id ? `/owner/buildings/${building.id}` : ''
    const submittedLabel = rental.created_at
        ? `Submitted ${formatDateTime(rental.created_at)}`
        : 'Submission date unavailable'

    return (
        <article className="owner-rental-card">
            <header className="owner-rental-card-header">
                <div className="owner-rental-card-tenant">
                    <span className="owner-rental-avatar" aria-hidden="true">
                        {getTenantInitial(tenant)}
                    </span>
                    <div className="owner-rental-card-identity">
                        <h2>{tenantName}</h2>
                        <p>{getTenantContact(tenant)}</p>
                    </div>
                </div>

                <div className="owner-rental-card-status">
                    <RentalStatusBadge rental={rental} />
                    <span className="owner-rental-ref">Rental #{rental.id}</span>
                </div>
            </header>

            <div className="owner-rental-card-body">
                <div className="owner-rental-card-property">
                    <span className="owner-rental-card-label">OFFICE SPACE</span>
                    <strong>{officeLabel}</strong>
                    <p>{buildingName}</p>
                    {location && <p className="owner-rental-card-location">{location}</p>}
                </div>

                <dl className="owner-rental-card-facts">
                    <div>
                        <dt>Monthly rent</dt>
                        <dd>{formatCurrency(rental.monthly_rent)}</dd>
                    </div>
                    <div>
                        <dt>Security deposit</dt>
                        <dd>{formatCurrency(rental.security_deposit)}</dd>
                    </div>
                    <div>
                        <dt>Lease starts</dt>
                        <dd>{formatDate(rental.start_date)}</dd>
                    </div>
                    <div>
                        <dt>Duration</dt>
                        <dd>{getDurationLabel(rental.duration_months)}</dd>
                    </div>
                    <div>
                        <dt>Lease ends</dt>
                        <dd>{formatDate(rental.end_date)}</dd>
                    </div>
                </dl>
            </div>

            <footer className="owner-rental-card-footer">
                <span className="owner-rental-card-submitted">{submittedLabel}</span>

                <div className="owner-rental-card-actions">
                    <Link
                        className="owner-rental-button owner-rental-button-secondary"
                        to={detailPath}
                        state={{ rental }}
                    >
                        View details
                        <ArrowRightIcon className="owner-rental-button-icon" />
                    </Link>

                    {status === 'pending' && onApprove && onReject && (
                        <>
                            <button
                                type="button"
                                className="owner-rental-button owner-rental-button-danger"
                                onClick={() => onReject(rental)}
                                disabled={Boolean(busyAction)}
                            >
                                {busyAction === 'reject' ? 'Rejecting…' : 'Reject'}
                            </button>

                            <button
                                type="button"
                                className="owner-rental-button owner-rental-button-primary"
                                onClick={() => onApprove(rental)}
                                disabled={Boolean(busyAction)}
                            >
                                {busyAction === 'approve' ? 'Approving…' : 'Approve'}
                            </button>
                        </>
                    )}

                    {status === 'approved' && (
                        <>
                            {officePath && (
                                <Link
                                    className="owner-rental-button owner-rental-button-secondary"
                                    to={officePath}
                                >
                                    View office
                                </Link>
                            )}

                            {buildingPath && (
                                <Link
                                    className="owner-rental-button owner-rental-button-secondary"
                                    to={buildingPath}
                                >
                                    View building
                                </Link>
                            )}

                            <Link
                                className="owner-rental-button owner-rental-button-secondary"
                                to="/owner/payments"
                            >
                                Payments
                            </Link>
                        </>
                    )}

                    {status !== 'pending' && status !== 'approved' && officePath && (
                        <Link
                            className="owner-rental-button owner-rental-button-secondary"
                            to={officePath}
                        >
                            View office
                        </Link>
                    )}
                </div>
            </footer>
        </article>
    )
}

export default OwnerRentalCard
