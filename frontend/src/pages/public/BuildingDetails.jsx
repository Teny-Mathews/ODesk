import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../../services/api'
import { getMediaUrl } from '../../services/urls'
import OfficeCard from '../../components/browse/OfficeCard'
import './BuildingDetails.css'

function getList(value) {
    return Array.isArray(value) ? value : []
}

function getLocation(building) {
    return [building.city, building.district, building.state]
        .filter(Boolean)
        .join(', ') || 'Location not provided'
}

function BuildingDetails() {
    const { id } = useParams()
    const [building, setBuilding] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        let isCurrent = true

        Promise.resolve()
            .then(() => {
                setBuilding(null)
                setLoading(true)
                setError('')
                return api.get(`/buildings/browse/${id}/`)
            })
            .then((response) => {
                if (isCurrent) setBuilding(response.data)
            })
            .catch((requestError) => {
                if (!isCurrent) return

                setError(
                    requestError.response?.status === 404
                        ? 'This building could not be found.'
                        : requestError.response?.data?.detail ||
                            requestError.response?.data?.error ||
                            'Unable to load this building. Please try again.'
                )
            })
            .finally(() => {
                if (isCurrent) setLoading(false)
            })

        return () => {
            isCurrent = false
        }
    }, [id])

    if (loading) {
        return (
            <div className="building-details-not-found" role="status" aria-live="polite">
                <p>Loading building details...</p>
            </div>
        )
    }

    if (!building) {
        return (
            <div className="building-details-not-found" role="alert">
                <h2>Building unavailable</h2>
                <p>{error || 'Building details are unavailable.'}</p>
                <Link to="/buildings">Back to Buildings</Link>
            </div>
        )
    }

    const offices = getList(building.office_spaces)
    const images = getList(building.images)
    const coverImage = getMediaUrl(images[0]?.image)
    const address = building.address || [
        building.city,
        building.district,
        building.state,
        building.pincode,
    ].filter(Boolean).join(', ')

    return (
        <div className="building-details-page">

            {/* Hero */}
            <section className="building-details-hero">
                {coverImage && (
                    <img
                        src={coverImage}
                        alt={building.building_name}
                        className="building-details-cover"
                    />
                )}

                <div className="building-details-overlay">
                    <div className="building-details-hero-content">
                        <span className="building-details-tag">
                            COMMERCIAL BUILDING
                        </span>

                        <h1>{building.building_name}</h1>

                        <p>
                            <span>Ã¢Å’â€“</span> {getLocation(building)}
                        </p>
                    </div>
                </div>
            </section>

            {/* Building Information */}
            <section className="building-details-content">

                <div className="building-details-info">
                    <div className="building-details-about">
                        <span className="building-details-section-tag">
                            ABOUT BUILDING
                        </span>

                        <h2>About this property</h2>

                        <p>{building.description || 'No description provided.'}</p>

                        <div className="building-details-address">
                            <h3>Address</h3>
                            <p>{address || 'Address not provided'}</p>
                        </div>
                    </div>

                    <div className="building-details-summary">
                        <div className="building-summary-item">
                            <span>Available Offices</span>
                            <strong>{offices.length}</strong>
                        </div>

                        <div className="building-summary-item">
                            <span>City</span>
                            <strong>{building.city || 'N/A'}</strong>
                        </div>

                        <div className="building-summary-item">
                            <span>State</span>
                            <strong>{building.state || 'N/A'}</strong>
                        </div>
                    </div>
                </div>

                {getList(building.amenities).length > 0 && (
                    <div className="building-details-address">
                        <h3>Amenities</h3>
                        <p>{building.amenities.join(', ')}</p>
                    </div>
                )}

                {/* Offices */}
                <div className="building-offices-section">
                    <div className="building-offices-header">
                        <div>
                            <span className="building-details-section-tag">
                                AVAILABLE SPACES
                            </span>

                            <h2>Offices in this building</h2>

                            <p>
                                Explore office spaces and find one
                                that suits your business.
                            </p>
                        </div>

                        <span className="building-available-count">
                            {offices.length} available
                        </span>
                    </div>

                    {offices.length > 0 ? (
                        <div className="building-offices-grid">
                            {offices.map((office) => (
                                <OfficeCard key={office.id} office={office} />
                            ))}
                        </div>
                    ) : (
                        <div className="building-no-offices">
                            <h3>No available offices</h3>
                            <p>There are no available offices in this building right now.</p>
                        </div>
                    )}
                </div>

            </section>

            {/* Back Button */}
            <div className="building-details-back">
                <Link to="/buildings">← Back to All Buildings</Link>
            </div>

        </div>
    )
}

export default BuildingDetails
