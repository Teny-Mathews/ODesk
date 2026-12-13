
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../services/api'
import { getMediaUrl } from '../../services/urls'
import './TenantBuildingDetails.css'

function getList(data, key) {
    if (Array.isArray(data)) return data
    if (Array.isArray(data?.results)) return data.results
    if (Array.isArray(data?.[key])) return data[key]
    return []
}

const getImageUrl = getMediaUrl

function formatPrice(value) {
    const amount = Number(value)

    if (value === null || value === undefined || value === '' || Number.isNaN(amount)) {
        return '—'
    }

    return `₹${amount.toLocaleString('en-IN')}`
}

function getBuildingId(office) {
    return (
        office.building?.id ||
        office.building_id ||
        (typeof office.building === 'number' ? office.building : null)
    )
}

const amenityDetails = {
    1: { name: 'Wi-Fi', icon: '⌁' },
    2: { name: 'Parking', icon: '🚗' },
    3: { name: 'AC Facilities', icon: '❄' },
    4: { name: 'Elevator', icon: '↟' },
    5: { name: 'Power Backup', icon: '⚡' },
    6: { name: '24/7 Security', icon: '🛡' }
}

function TenantBuildingDetails() {
    const { id } = useParams()
    const navigate = useNavigate()

    const [building, setBuilding] = useState(null)
    const [offices, setOffices] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const fetchBuildingDetails = useCallback(async () => {
        try {
            setLoading(true)
            setError('')

            // Tenant browse APIs
            const [buildingResponse, officesResponse] = await Promise.all([
                api.get(`/buildings/browse/${id}/`),
                api.get('/buildings/offices/browse/')
            ])

            const buildingData =
                buildingResponse.data?.building ||
                buildingResponse.data

            setBuilding(buildingData)

            const officeList = getList(
                officesResponse.data,
                'offices'
            )

            // Filter offices belonging to this building
            // and show only available offices.
            const availableOffices = officeList.filter((office) => {
                const officeBuildingId = getBuildingId(office)

                return (
                    String(officeBuildingId) === String(id) &&
                    String(office.status || '').toLowerCase() === 'available'
                )
            })

            setOffices(availableOffices)

        } catch (err) {
            console.error('Error fetching tenant building details:', err)

            setError(
                err.response?.data?.detail ||
                err.response?.data?.error ||
                'Failed to load building details. Please try again.'
            )
        } finally {
            setLoading(false)
        }
    }, [id])

    useEffect(() => {
        Promise.resolve().then(fetchBuildingDetails)
    }, [fetchBuildingDetails])

    const getBuildingLocation = () => {
        return [
            building?.address,
            building?.city,
            building?.district,
            building?.state
        ].filter(Boolean).join(', ')
    }

    const getAmenities = () => {
        const rawAmenities = building?.amenities || []

        return rawAmenities.map((amenity) => {
            const amenityId =
                typeof amenity === 'object'
                    ? amenity.id
                    : amenity

            const knownAmenity = amenityDetails[amenityId]

            if (knownAmenity) return knownAmenity

            if (typeof amenity === 'string') {
                return {
                    name: amenity,
                    icon: '✦'
                }
            }

            return {
                name:
                    amenity?.name ||
                    amenity?.amenity_name ||
                    amenity?.title ||
                    'Amenity',
                icon: '✦'
            }
        })
    }

    const amenities = getAmenities()

    const buildingImages = Array.isArray(building?.images)
        ? building.images
        : []

    const buildingCover = getImageUrl(
        buildingImages[0]?.image || buildingImages[0]?.url
    )

    const getOfficeStatus = (status) => {
        return String(status || 'available')
            .toLowerCase()
            .replaceAll('_', ' ')
    }

    if (loading) {
        return (
            <div className="owner-building-details-page">
                <div className="owner-building-loading">
                    <div className="owner-building-spinner"></div>
                    <p>Loading building details...</p>
                </div>
            </div>
        )
    }

    if (error || !building) {
        return (
            <div className="owner-building-details-page">
                <div className="owner-building-error">
                    <h2>Unable to load building</h2>

                    <p>{error || 'Building information could not be found.'}</p>

                    <button onClick={fetchBuildingDetails}>
                        Try Again
                    </button>

                    <button
                        className="secondary"
                        onClick={() => navigate('/tenant/browse-buildings')}
                    >
                        Back to Browse
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="owner-building-details-page">

            {/* TOP BAR */}

            <div className="owner-building-topbar">
                <button
                    className="owner-building-back-btn"
                    onClick={() => navigate('/tenant/browse-buildings')}
                >
                    <span>←</span>
                    Back to Browse
                </button>
            </div>

            {/* HERO */}

            <section className="owner-building-hero">

                {buildingCover && (
                    <img
                        src={buildingCover}
                        alt={building.building_name || 'Building'}
                        className="owner-building-cover"
                        onError={(e) => {
                            e.currentTarget.style.display = 'none'
                        }}
                    />
                )}

                <div className="owner-building-hero-overlay">
                    <div className="owner-building-hero-content">

                        <span className="owner-building-active-label">
                            <span></span>
                            Property Details
                        </span>

                        <h1>{building.building_name || 'Building Details'}</h1>

                        <p className="owner-building-hero-location">
                            <span>📍</span>
                            {getBuildingLocation() || 'Location unavailable'}
                        </p>

                        {building.description && (
                            <p className="owner-building-hero-description">
                                {building.description}
                            </p>
                        )}

                    </div>
                </div>

                {!buildingCover && (
                    <div className="owner-building-no-cover">
                        🏢
                    </div>
                )}

            </section>

            {/* STATISTICS */}

            <section className="owner-building-stats">

                <div className="owner-building-stat-card">
                    <div className="owner-building-stat-icon">
                        ▦
                    </div>
                    <div>
                        <p>Available Offices</p>
                        <h2>{offices.length}</h2>
                    </div>
                </div>

                <div className="owner-building-stat-card">
                    <div className="owner-building-stat-icon available">
                        ✓
                    </div>
                    <div>
                        <p>Property Amenities</p>
                        <h2>{amenities.length}</h2>
                    </div>
                </div>

                <div className="owner-building-stat-card">
                    <div className="owner-building-stat-icon rented">
                        📍
                    </div>
                    <div>
                        <p>Location</p>
                        <h2>{building.city || building.district || '—'}</h2>
                    </div>
                </div>

                <div className="owner-building-stat-card">
                    <div className="owner-building-stat-icon rental">
                        🏢
                    </div>
                    <div>
                        <p>Property Type</p>
                        <h2>Commercial</h2>
                    </div>
                </div>

            </section>

            {/* MAIN CONTENT */}

            <main className="owner-building-main-grid">

                <div className="owner-building-left-column">

                    {/* ABOUT BUILDING */}

                    <section className="owner-building-panel">

                        <div className="owner-building-panel-heading">
                            <span className="panel-heading-icon">▤</span>
                            <h2>About This Building</h2>
                        </div>

                        <div className="owner-building-info-table">

                            <div className="owner-building-info-row">
                                <span>Building Name</span>
                                <strong>{building.building_name || '—'}</strong>
                            </div>

                            <div className="owner-building-info-row">
                                <span>Address</span>
                                <strong>{building.address || '—'}</strong>
                            </div>

                            <div className="owner-building-info-row">
                                <span>City</span>
                                <strong>{building.city || '—'}</strong>
                            </div>

                            <div className="owner-building-info-row">
                                <span>District</span>
                                <strong>{building.district || '—'}</strong>
                            </div>

                            <div className="owner-building-info-row">
                                <span>State</span>
                                <strong>{building.state || '—'}</strong>
                            </div>

                            <div className="owner-building-info-row">
                                <span>Pincode</span>
                                <strong>{building.pincode || '—'}</strong>
                            </div>

                            <div className="owner-building-info-row description-row">
                                <span>Description</span>
                                <strong>
                                    {building.description || 'No description available.'}
                                </strong>
                            </div>

                        </div>
                    </section>

                    {/* GALLERY */}

                    <section className="owner-building-panel owner-building-gallery-panel">

                        <div className="owner-building-panel-heading gallery-heading">

                            <div className="owner-building-heading-left">
                                <span className="panel-heading-icon">▧</span>
                                <h2>Gallery</h2>
                            </div>

                            <span className="owner-building-photo-count">
                                {buildingImages.length} Photos
                            </span>

                        </div>

                        {buildingImages.length > 0 ? (

                            <div className="owner-building-gallery">

                                <div className="owner-building-gallery-main">
                                    <img
                                        src={getImageUrl(buildingImages[0]?.image || buildingImages[0]?.url)}
                                        alt="Building"
                                        onError={(e) => {
                                            e.currentTarget.style.display = 'none'
                                        }}
                                    />
                                </div>

                                <div className="owner-building-gallery-side">

                                    {buildingImages.slice(1, 4).map((image, index) => (
                                        <div
                                            className="owner-building-gallery-small"
                                            key={image.id || index}
                                        >
                                            <img
                                                src={getImageUrl(image.image || image.url)}
                                                alt={`Building photo ${index + 2}`}
                                                loading="lazy"
                                                onError={(e) => {
                                                    e.currentTarget.style.display = 'none'
                                                }}
                                            />
                                        </div>
                                    ))}

                                </div>

                            </div>

                        ) : (

                            <div className="owner-building-gallery-empty">
                                <span>▧</span>
                                <p>No building photos available.</p>
                            </div>

                        )}

                    </section>

                </div>

                {/* RIGHT COLUMN */}

                <div className="owner-building-right-column">

                    {/* AMENITIES */}

                    <section className="owner-building-panel owner-building-amenities-panel">

                        <div className="owner-building-panel-heading">
                            <span className="panel-heading-icon">✦</span>
                            <h2>Building Amenities</h2>
                        </div>

                        {amenities.length > 0 ? (

                            <div className="owner-building-amenities-grid">

                                {amenities.map((amenity, index) => (
                                    <div
                                        className="owner-building-amenity"
                                        key={`${amenity.name}-${index}`}
                                    >
                                        <span>{amenity.icon}</span>
                                        <p>{amenity.name}</p>
                                    </div>
                                ))}

                            </div>

                        ) : (

                            <div className="owner-building-no-amenities">
                                No amenities have been added to this building.
                            </div>

                        )}

                    </section>

                    {/* AVAILABLE OFFICES */}

                    <section className="owner-building-panel owner-building-offices-panel">

                        <div className="owner-building-panel-heading owner-building-offices-heading">

                            <div className="owner-building-heading-left">
                                <span className="panel-heading-icon">▣</span>

                                <div>
                                    <h2>Available Office Spaces</h2>
                                    <p>Explore offices available for rent</p>
                                </div>
                            </div>

                            <span className="owner-building-office-count">
                                {offices.length} Available
                            </span>

                        </div>

                        {offices.length > 0 ? (

                            <div className="owner-building-office-list">

                                {offices.map((office) => {

                                    const officeImages = Array.isArray(office.images)
                                        ? office.images
                                        : []

                                    const officeImage = getImageUrl(
                                        officeImages[0]?.image ||
                                        officeImages[0]?.url
                                    )

                                    const status = getOfficeStatus(office.status)

                                    return (
                                        <article
                                            className="owner-building-office-card"
                                            key={office.id}
                                        >

                                            <div className="owner-building-office-image">

                                                {officeImage ? (
                                                    <img
                                                        src={officeImage}
                                                        alt={`Office ${office.office_number || ''}`}
                                                        loading="lazy"
                                                        onError={(e) => {
                                                            e.currentTarget.style.display = 'none'
                                                        }}
                                                    />
                                                ) : (
                                                    <div className="owner-building-office-image-placeholder">
                                                        🏢
                                                    </div>
                                                )}

                                                <span className={`owner-building-office-status ${status.replaceAll(' ', '-')}`}>
                                                    <span></span>
                                                    {status}
                                                </span>

                                            </div>

                                            <div className="owner-building-office-details">

                                                <div className="owner-building-office-title-row">
                                                    <span className="owner-building-office-label">
                                                        AVAILABLE OFFICE
                                                    </span>

                                                    <h3>
                                                        Office {office.office_number || '—'}
                                                    </h3>
                                                </div>

                                                <div className="owner-building-office-facts">

                                                    <div>
                                                        <span>Area</span>
                                                        <strong>
                                                            {office.area_sqft || '—'} sqft
                                                        </strong>
                                                    </div>

                                                    <div>
                                                        <span>Monthly Rent</span>
                                                        <strong>
                                                            {formatPrice(office.monthly_rent)}
                                                            <small>/mo</small>
                                                        </strong>
                                                    </div>

                                                    <div>
                                                        <span>Security Deposit</span>
                                                        <strong>
                                                            {formatPrice(office.security_deposit)}
                                                        </strong>
                                                    </div>

                                                </div>

                                                {office.description && (
                                                    <p className="owner-building-office-description">
                                                        {office.description}
                                                    </p>
                                                )}

                                                <button
                                                    className="owner-building-office-view-btn"
                                                    onClick={() => navigate(
                                                        `/tenant/offices/${office.id}`
                                                    )}
                                                >
                                                    View Office Details
                                                    <span>→</span>
                                                </button>

                                            </div>

                                        </article>
                                    )
                                })}

                            </div>

                        ) : (

                            <div className="owner-building-no-offices">
                                <span>▣</span>
                                <h3>No Available Offices</h3>
                                <p>
                                    There are currently no available offices
                                    in this building. Please check again later.
                                </p>
                            </div>

                        )}

                    </section>

                </div>

            </main>

            {/* LOCATION DETAILS */}

            <section className="owner-building-bottom-grid">

                <div className="owner-building-location-panel">

                    <div className="owner-building-panel-heading">
                        <span className="panel-heading-icon">📍</span>
                        <h2>Location Details</h2>
                    </div>

                    <div className="owner-building-location-content">

                        <div className="owner-building-location-visual">
                            <span>📍</span>

                            <strong>
                                {building.city || building.district || 'Property Location'}
                            </strong>

                            <small>{building.state || ''}</small>
                        </div>

                        <div className="owner-building-location-text">

                            <h3>{building.building_name}</h3>

                            <p>
                                {[
                                    building.address,
                                    building.city,
                                    building.district,
                                    building.state,
                                    building.pincode
                                ].filter(Boolean).join(', ')}
                            </p>

                            <span>Property address</span>

                        </div>

                    </div>

                </div>

                <div className="owner-building-overview-banner">

                    <div>
                        <span className="panel-heading-icon">▦</span>
                        <h2>Find Your Workspace</h2>

                        <p>
                            Explore the available office spaces in this
                            building and discover a place for your business.
                        </p>
                    </div>

                    <div className="owner-building-overview-decoration">
                        🏢
                    </div>

                </div>

            </section>

        </div>
    )
}

export default TenantBuildingDetails
