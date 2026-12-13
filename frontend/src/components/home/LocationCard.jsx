import { Link } from 'react-router-dom'
import { ArrowRightIcon, BuildingIcon, LocationPinIcon } from './HomeIcons'

function LocationCard({ location }) {
    const subtitle = [location.district, location.state]
        .filter(Boolean)
        .join(', ')

    return (
        <Link to="/buildings" className="location-card">
            <div className="location-card-media">
                {location.image ? (
                    <img
                        src={location.image}
                        alt={`${location.city} commercial office buildings`}
                        loading="lazy"
                    />
                ) : (
                    <div
                        className="location-card-placeholder"
                        role="img"
                        aria-label={`${location.city} location`}
                    >
                        <BuildingIcon className="placeholder-icon" />
                    </div>
                )}
                <div className="location-card-overlay" aria-hidden="true" />
            </div>

            <div className="location-card-body">
                <div className="location-card-heading">
                    <span className="location-pin-badge">
                        <LocationPinIcon className="location-pin-icon" />
                        <span>{subtitle || 'Available Location'}</span>
                    </span>
                    <h3>{location.city}</h3>
                </div>

                <div className="location-card-footer">
                    <p className="location-counts">
                        <span>
                            {location.buildingCount}{' '}
                            {location.buildingCount === 1 ? 'Building' : 'Buildings'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                            {location.availableOfficeCount}{' '}
                            {location.availableOfficeCount === 1 ? 'Available Office' : 'Available Offices'}
                        </span>
                    </p>
                    <span className="location-card-cta">
                        <span>Explore</span>
                        <ArrowRightIcon className="btn-arrow-icon" />
                    </span>
                </div>
            </div>
        </Link>
    )
}

export default LocationCard
