import { Link } from 'react-router-dom'
import { getMediaUrl } from '../../services/urls'
import { ArrowRightIcon, BuildingIcon, LocationPinIcon } from './HomeIcons'

function formatStatusLabel(status) {
    return (status || 'available')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function FeaturedWorkspaceCard({ office }) {
    const building = office.building || {}
    const location = [
        building.address,
        building.city,
        building.district,
        building.state,
    ].filter(Boolean).join(', ') || 'Location not provided'

    const image =
        getMediaUrl(office.images?.[0]?.image) ||
        getMediaUrl(building.images?.[0]?.image)

    const formattedRent = Number.isFinite(Number(office.monthly_rent))
        ? `₹${Number(office.monthly_rent).toLocaleString('en-IN')}`
        : 'N/A'

    const formattedArea = office.area_sqft != null
        ? `${Number(office.area_sqft).toLocaleString('en-IN')} sq.ft.`
        : 'N/A'

    const statusLabel = formatStatusLabel(office.status)
    const officeTitle = `Office ${office.office_number || `#${office.id}`}`

    return (
        <article className="featured-card">
            <div className="featured-card-media">
                {image ? (
                    <img
                        src={image}
                        alt={`${officeTitle}${building.building_name ? ` at ${building.building_name}` : ''}`}
                        loading="lazy"
                    />
                ) : (
                    <div
                        className="featured-card-image-placeholder"
                        role="img"
                        aria-label="No office image available"
                    >
                        <BuildingIcon className="placeholder-icon" />
                    </div>
                )}

                <span className="featured-availability-badge">
                    {statusLabel}
                </span>
            </div>

            <div className="featured-card-content">
                <div className="featured-card-top">
                    <span className="featured-building-name">
                        {building.building_name || 'Commercial Building'}
                    </span>
                    <h3>{officeTitle}</h3>
                    <p className="featured-location">
                        <LocationPinIcon className="featured-meta-icon" />
                        <span>{location}</span>
                    </p>
                </div>

                <div className="featured-metrics">
                    <div className="featured-metric">
                        <small>Monthly Rent</small>
                        <strong>{formattedRent}<span> / mo</span></strong>
                    </div>
                    <div className="featured-metric">
                        <small>Area</small>
                        <strong>{formattedArea}</strong>
                    </div>
                </div>

                <Link to={`/offices/${office.id}`} className="featured-link">
                    <span>View Details</span>
                    <ArrowRightIcon className="btn-arrow-icon" />
                </Link>
            </div>
        </article>
    )
}

export default FeaturedWorkspaceCard
