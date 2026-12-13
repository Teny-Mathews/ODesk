import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getMediaUrl } from '../../services/urls'
import './RentalCard.css'

function formatDate(value) {
    if (!value) return 'Not set'
    const date = new Date(`${value}T00:00:00`)
    if (Number.isNaN(date.getTime())) return 'Not set'
    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

function formatCurrency(value) {
    if (value == null || value === '') return 'Not provided'
    const amount = Number(value)
    return Number.isFinite(amount)
        ? `₹${amount.toLocaleString('en-IN')}`
        : 'Not provided'
}

function getImage(office) {
    const image = office?.images?.[0]
    return getMediaUrl(image?.image || image?.image_url || image?.url || image)
}

function RentalCard({ rental, status, onCancel, cancelling = false }) {
    const [failedImage, setFailedImage] = useState('')
    const office = rental.office_space_details || {}
    const building = office.building || {}
    const officeLabel = office.office_number
        ? `Office ${office.office_number}`
        : `Office #${rental.office_space || rental.id}`
    const image = getImage(office)
    const showImage = Boolean(image) && failedImage !== image
    const location = [building.address, building.city, building.district, building.state]
        .filter(Boolean)
        .join(', ')
    const duration = Number(rental.duration_months)
    const durationLabel = Number.isFinite(duration) && duration > 0
        ? `${duration} ${duration === 1 ? 'month' : 'months'}`
        : 'Not provided'
    const rent = formatCurrency(rental.monthly_rent)
    const deposit = formatCurrency(rental.security_deposit)

    return (
        <article className="tenant-rental-card">
            <div className="tenant-rental-card-media">
                {showImage ? (
                    <img
                        src={image}
                        alt={officeLabel}
                        loading="lazy"
                        onError={() => setFailedImage(image)}
                    />
                ) : null}
                <div className="tenant-rental-image-placeholder" hidden={showImage}>
                    <i className="bi bi-building" aria-hidden="true"></i>
                    <span>Office image unavailable</span>
                </div>
                <span className={`tenant-rental-status-badge ${status.className}`}>
                    {status.label}
                </span>
            </div>

            <div className="tenant-rental-card-content">
                <div className="tenant-rental-card-heading">
                    <div>
                        <span className="tenant-rental-card-kicker">RENTAL #{rental.id}</span>
                        <h3>{officeLabel}</h3>
                        <p className="tenant-rental-building-name">
                            {building.building_name || 'Building details unavailable'}
                        </p>
                    </div>
                </div>

                <p className="tenant-rental-location">
                    <i className="bi bi-geo-alt" aria-hidden="true"></i>
                    {location || 'Location not provided'}
                </p>

                <div className="tenant-rental-facts">
                    <div><span>Monthly rent</span><strong>{rent}</strong></div>
                    <div><span>Security deposit</span><strong>{deposit}</strong></div>
                    <div><span>Lease starts</span><strong>{formatDate(rental.start_date)}</strong></div>
                    <div><span>Lease ends</span><strong>{formatDate(rental.end_date)}</strong></div>
                    <div><span>Duration</span><strong>{durationLabel}</strong></div>
                </div>

                <div className="tenant-rental-card-actions">
                    <Link
                        className="tenant-rental-primary-action"
                        to={`/tenant/my-rentals/${rental.id}`}
                        state={{ rental }}
                    >
                        Rental details <i className="bi bi-arrow-right" aria-hidden="true"></i>
                    </Link>
                    {office.id && (
                        <Link
                            className="tenant-rental-secondary-action"
                            to={`/tenant/offices/${office.id}`}
                            state={{ office, rental, fromRentedOffices: status.raw === 'approved' }}
                        >
                            View office
                        </Link>
                    )}
                    {status.raw === 'pending' && onCancel && (
                        <button
                            className="tenant-rental-cancel-action"
                            type="button"
                            onClick={() => onCancel(rental)}
                            disabled={cancelling}
                        >
                            {cancelling ? 'Cancelling…' : 'Cancel request'}
                        </button>
                    )}
                </div>
            </div>
        </article>
    )
}

export default RentalCard
