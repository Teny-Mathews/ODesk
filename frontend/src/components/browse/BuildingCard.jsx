
import { Link } from 'react-router-dom'
import { getMediaUrl } from '../../services/urls'

/**
 * Shared Building Card component for browsing.
 * Supports 'public' and 'tenant' variants to preserve existing designs.
 */
function BuildingCard({ building = {}, variant = 'public', baseUrl = '/buildings' }) {
    const {
        id,
        building_name,
        description,
        city,
        district,
        state,
        address,
        images,
        offices,
        startingPrice,
        amenities
    } = building

    const location = [address, city, district, state]
        .filter(Boolean)
        .join(', ') || 'Location not provided'

    const image = images && images.length > 0
        ? getMediaUrl(images[0]?.image || images[0]?.image_url || images[0]?.url || images[0])
        : ''

    const formatPrice = (price) => {
        return Number(price || 0).toLocaleString('en-IN')
    }

    if (variant === 'tenant') {
        return (
            <article className="tenant-browse-card">
                <div className="tenant-browse-card-image">
                    {image ? (
                        <img
                            src={image}
                            alt={building_name}
                            onError={(e) => {
                                e.currentTarget.style.display = 'none'
                                e.currentTarget.nextElementSibling.style.display = 'flex'
                            }}
                        />
                    ) : null}
                    <div
                        className="tenant-browse-image-placeholder"
                        style={{ display: image ? 'none' : 'flex' }}
                    >
                        <i className="bi bi-buildings"></i>
                        <span>Building Image</span>
                    </div>

                    <span className="tenant-browse-badge">
                        <i className="bi bi-building"></i>
                        Commercial
                    </span>
                </div>

                <div className="tenant-browse-card-content">
                    <div className="tenant-card-category">PROPERTY</div>
                    <h3>{building_name || 'Commercial Building'}</h3>

                    <p className="tenant-browse-location">
                        <i className="bi bi-geo-alt-fill"></i>
                        {location}
                    </p>

                    <p className="tenant-browse-description">
                        {description || 'Explore offices available in this commercial building.'}
                    </p>

                    {amenities?.length > 0 && (
                        <div className="tenant-browse-amenities">
                            {amenities.slice(0, 3).map((amenity, index) => (
                                <span key={index}>
                                    {typeof amenity === 'string'
                                        ? amenity
                                        : amenity?.name || amenity?.amenity_name || 'Amenity'}
                                </span>
                            ))}
                            {amenities.length > 3 && (
                                <span>+{amenities.length - 3} more</span>
                            )}
                        </div>
                    )}

                    <div className="tenant-card-bottom">
                        <span className="tenant-card-bottom-note">Explore this property</span>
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
        <div className="building-card">
            <div className="building-card-image">
                    {image && <img src={image} alt={building_name || 'Building'} onError={(e) => { e.currentTarget.style.display = 'none' }} />}
                <span className="building-card-badge">Commercial</span>
            </div>

            <div className="building-card-content">
                <h3>{building_name}</h3>
                <p className="building-card-location">
                    <span>⌖</span>
                    {location}
                </p>
                <p className="building-card-description">
                    {description || 'No description provided.'}
                </p>

                <div className="building-card-info">
                    <span>{offices || 0} Available Offices</span>
                    <div className="building-card-price">
                        <small>Starting from</small>
                        <strong>
                            {startingPrice === null || startingPrice === undefined
                                ? 'N/A'
                                : `₹${formatPrice(startingPrice)}`}
                        </strong>
                    </div>
                </div>

                <Link to={`${baseUrl}/${id}`} className="building-card-button">
                    View Building Details
                </Link>
            </div>
        </div>
    )
}

export default BuildingCard
