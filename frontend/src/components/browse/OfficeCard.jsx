
import { Link } from 'react-router-dom'
import { getMediaUrl } from '../../services/urls'

/**
 * Shared Office Card component for browsing.
 * Supports 'public' and 'tenant' variants to preserve existing designs.
 */
function OfficeCard({ office = {}, variant = 'public', baseUrl = '/offices' }) {
    const {
        id,
        office_number,
        description,
        monthly_rent,
        area_sqft,
        status,
        images,
        building,
        amenities
    } = office

    const formatPrice = (price) => {
        return Number(price || 0).toLocaleString('en-IN')
    }

    const imageSource = images?.[0] || building?.images?.[0]
    const image = imageSource
        ? getMediaUrl(imageSource?.image || imageSource?.image_url || imageSource?.url || imageSource)
        : ''

    const buildingName = building?.building_name || 'Commercial Building'
    const statusLabel = (status || 'available').replace(/_/g, ' ')
    const isAvailable = status.toLowerCase() === 'available'

    if (variant === 'tenant') {
        return (
            <article className="tenant-browse-card">
                <div className="tenant-browse-card-image">
                    {image ? (
                        <img
                            src={image}
                            alt={`Office ${office_number || ''}`}
                            onError={(e) => {
                                e.currentTarget.style.display = 'none'
                                e.currentTarget.nextSibling.style.display = 'flex'
                            }}
                        />
                    ) : null}
                    <div
                        className="tenant-browse-image-placeholder"
                        style={{ display: image ? 'none' : 'flex' }}
                    >
                        <i className="bi bi-door-open"></i>
                        <span>Office Image</span>
                    </div>

                    <span className={`tenant-browse-badge ${isAvailable ? 'available' : ''}`}>
                        <i className={`bi ${isAvailable ? 'bi-check-circle' : 'bi-dash-circle'}`}></i>
                        {statusLabel}
                    </span>
                </div>

                <div className="tenant-browse-card-content">
                    <div className="tenant-card-category">OFFICE SPACE</div>
                    <h3>Office {office_number}</h3>

                    <p className="tenant-browse-location">
                        <i className="bi bi-buildings"></i>
                        {buildingName}
                    </p>
                    <p className="tenant-browse-location">
                        <i className="bi bi-geo-alt-fill"></i>
                        {[building?.address, building?.city, building?.district, building?.state]
                            .filter(Boolean)
                            .join(', ') || 'Location unavailable'}
                    </p>

                    <p className="tenant-browse-description">
                        {description || `Premium office space with ${area_sqft || 'ample'} sq.ft area.`}
                    </p>

                    <div className="tenant-browse-office-info">
                        <div className="tenant-office-area">
                            <i className="bi bi-bounding-box"></i>
                            <span>
                                <strong>{area_sqft || '—'}</strong>
                                <small>Sq.Ft</small>
                            </span>
                        </div>
                        <div className="tenant-browse-office-price">
                            <small>Monthly Rent</small>
                            <strong>₹{formatPrice(monthly_rent)}</strong>
                        </div>
                    </div>

                    {amenities?.length > 0 && (
                        <div className="tenant-browse-amenities">
                            {amenities.slice(0, 3).map((amenity, index) => (
                                <span key={amenity?.id || index}>
                                    {typeof amenity === 'string'
                                        ? amenity
                                        : amenity.name || amenity.amenity_name || 'Amenity'}
                                </span>
                            ))}
                            {amenities.length > 3 && <span>+{amenities.length - 3} more</span>}
                        </div>
                    )}

                    <div className="tenant-card-bottom">
                        <span className="tenant-card-bottom-note">Ready for rental</span>
                        <Link to={`${baseUrl}/${id}`} className="tenant-browse-button">
                            View Details
                            <i className="bi bi-arrow-up-right"></i>
                        </Link>
                    </div>
                </div>
            </article>
        )
    }

    // Default 'public' variant
    return (
        <div className="building-office-card">
            <div className="building-office-image">
                {image && (
                    <img
                        src={image}
                        alt={`Office ${office_number || ''}`}
                        onError={(e) => { e.currentTarget.style.display = 'none' }}
                    />
                )}

                <span
                    className={`office-status ${isAvailable
                        ? 'office-status-available'
                        : 'office-status-rented'
                        }`}
                >
                    {statusLabel}
                </span>
            </div>

            <div className="building-office-card-content">
                <h3>Office {office_number}</h3>

                <p className="building-office-area">
                    {area_sqft ?? 'N/A'} sq.ft.
                </p>

                <div className="building-office-price">
                    <strong>
                        ₹{formatPrice(monthly_rent)}
                    </strong>
                    <span>/ month</span>
                </div>

                <Link
                    to={`${baseUrl}/${id}`}
                    className="building-office-button"
                >
                    View Office Details
                </Link>
            </div>
        </div>
    )
}

export default OfficeCard
