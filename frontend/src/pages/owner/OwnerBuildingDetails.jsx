
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../services/api'
import { getMediaUrl } from '../../services/urls'
import { getOfficeRentalPresentation } from '../../utils/rentalPresentation'
import './OwnerBuildingDetails.css'

const getImageUrl = getMediaUrl

function formatPrice(value) {
    const amount = Number(value)

    if (Number.isNaN(amount)) return '—'

    return `₹${amount.toLocaleString('en-IN')}`
}

const amenityDetails = {
    1: { name: 'Wi-Fi', icon: '⌁' },
    2: { name: 'Parking', icon: '🚗' },
    3: { name: 'AC Facilities', icon: '❄' },
    4: { name: 'Elevator', icon: '↟' },
    5: { name: 'Power Backup', icon: '⚡' },
    6: { name: '24/7 Security', icon: '🛡' }
}

function OwnerBuildingDetails() {
    const { id } = useParams()
    const navigate = useNavigate()

    const [building, setBuilding] = useState(null)
    const [offices, setOffices] = useState([])
    const [rentals, setRentals] = useState([])
    const [buildingImages, setBuildingImages] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [deleting, setDeleting] = useState(false)

    const fetchBuildingDetails = useCallback(async () => {
        try {
            setLoading(true)
            setError('')

            const [
                buildingResponse,
                officesResponse,
                imagesResponse,
                rentalsResponse
            ] = await Promise.all([
                api.get(`/buildings/detailview/${id}/`),
                api.get(`/buildings/${id}/offices/`),
                api.get(`/buildings/${id}/images/`),
                api.get('/rentals/owner-requests/')
            ])

            setBuilding(buildingResponse.data)
            setRentals(Array.isArray(rentalsResponse.data)
                ? rentalsResponse.data
                : rentalsResponse.data?.results || [])

            const images = Array.isArray(imagesResponse.data)
                ? imagesResponse.data
                : imagesResponse.data?.results || []

            setBuildingImages(images)

            const officeList = Array.isArray(officesResponse.data)
                ? officesResponse.data
                : officesResponse.data?.results || []

            const officesWithImages = await Promise.all(
                officeList.map(async (office) => {
                    try {
                        const imageResponse = await api.get(
                            `/buildings/${id}/offices/${office.id}/images/`
                        )

                        const officeImages = Array.isArray(imageResponse.data)
                            ? imageResponse.data
                            : imageResponse.data?.results || []

                        return {
                            ...office,
                            images: officeImages
                        }
                    } catch (imageError) {
                        console.error(
                            `Error fetching images for office ${office.id}:`,
                            imageError
                        )

                        return {
                            ...office,
                            images: office.images || []
                        }
                    }
                })
            )

            setOffices(officesWithImages)

        } catch (err) {
            console.error('Error fetching building details:', err)
            setError('Failed to load building details.')
        } finally {
            setLoading(false)
        }
    }, [id])

    useEffect(() => {
        Promise.resolve().then(fetchBuildingDetails)
    }, [fetchBuildingDetails])

    const handleDelete = async () => {
        const confirmDelete = window.confirm(
            `Are you sure you want to delete "${building.building_name}"? This action cannot be undone.`
        )

        if (!confirmDelete) return

        try {
            setDeleting(true)
            setError('')

            await api.delete(`/buildings/detailview/${id}/`)

            alert('Building deleted successfully!')
            navigate('/owner/buildings')

        } catch (err) {
            console.error('Error deleting building:', err)

            if (err.response?.status === 409) {
                setError(
                    'This building cannot be deleted because it has office spaces or related rental records.'
                )
            } else {
                setError(
                    err.response?.data?.detail ||
                    'Failed to delete building. Please try again.'
                )
            }
        } finally {
            setDeleting(false)
        }
    }

    const availableOffices = offices.filter(
        office => office.status === 'available'
    )

    const getOfficePresentation = office =>
        getOfficeRentalPresentation(office, rentals)

    const rentedOffices = offices.filter(office => {
        const presentation = getOfficePresentation(office)
        return presentation.phase === 'current' ||
            (office.status === 'rented' && presentation.phase !== 'reserved')
    })

    const reservedOffices = offices.filter(
        office => getOfficePresentation(office).phase === 'reserved'
    )

    const monthlyRentalValue = rentedOffices.reduce(
        (total, office) => total + (Number(office.monthly_rent) || 0),
        0
    )

    const buildingCover =
        buildingImages[0]?.image ||
        building?.images?.[0]?.image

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

    if (error && !building) {
        return (
            <div className="owner-building-details-page">
                <div className="owner-building-error">
                    <h2>Unable to load building</h2>
                    <p>{error}</p>

                    <button onClick={fetchBuildingDetails}>
                        Try Again
                    </button>

                    <button
                        className="secondary"
                        onClick={() => navigate('/owner/buildings')}
                    >
                        Back to My Buildings
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="owner-building-details-page">

            {/* TOP TOOLBAR */}

            <div className="owner-building-topbar">

                <button
                    className="owner-building-back-btn"
                    onClick={() => navigate('/owner/buildings')}
                >
                    <span>←</span>
                    Back to My Buildings
                </button>

                <div className="owner-building-top-actions">

                    <button
                        className="owner-building-edit-btn"
                        onClick={() => navigate(`/owner/buildings/${id}/edit`)}
                    >
                        ✎ Edit Building
                    </button>

                    <button
                        className="owner-building-delete-btn"
                        onClick={handleDelete}
                        disabled={deleting}
                    >
                        ⌫ {deleting ? 'Deleting...' : 'Delete Building'}
                    </button>

                </div>

            </div>

            {error && building && (
                <div className="owner-building-action-error">
                    {error}
                </div>
            )}

            {/* HERO */}

            <section className="owner-building-hero">

                {buildingCover && (
                    <img
                        src={getImageUrl(buildingCover)}
                        alt={building.building_name}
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
                            Active Property
                        </span>

                        <h1>{building.building_name}</h1>

                        <p className="owner-building-hero-location">
                            <span>📍</span>
                            {[
                                building.address,
                                building.city,
                                building.district,
                                building.state
                            ].filter(Boolean).join(', ')}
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
                    <div className="owner-building-stat-icon">▦</div>
                    <div>
                        <p>Total Offices</p>
                        <h2>{offices.length}</h2>
                    </div>
                </div>

                <div className="owner-building-stat-card">
                    <div className="owner-building-stat-icon available">✓</div>
                    <div>
                        <p>Available Offices</p>
                        <h2>{availableOffices.length}</h2>
                    </div>
                </div>

                <div className="owner-building-stat-card">
                    <div className="owner-building-stat-icon rented">⌂</div>
                    <div>
                        <p>Currently Rented Offices</p>
                        <h2>{rentedOffices.length}</h2>
                        <small>{reservedOffices.length} reserved for future start dates</small>
                    </div>
                </div>

                <div className="owner-building-stat-card">
                    <div className="owner-building-stat-icon rental">₹</div>
                    <div>
                        <p>Monthly Rental Value</p>
                        <h2>{formatPrice(monthlyRentalValue)}</h2>
                    </div>
                </div>

            </section>

            {/* MAIN TWO COLUMN AREA */}

            <main className="owner-building-main-grid">

                {/* LEFT COLUMN */}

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
                                    {building.description || 'No description added.'}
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
                                        src={getImageUrl(buildingImages[0]?.image)}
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
                                                src={getImageUrl(image.image)}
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
                                <p>No building photos uploaded yet.</p>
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
                            <h2>Amenities</h2>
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

                    {/* OFFICE SPACES */}

                    <section className="owner-building-panel owner-building-offices-panel">

                        <div className="owner-building-panel-heading owner-building-offices-heading">

                            <div className="owner-building-heading-left">
                                <span className="panel-heading-icon">▣</span>

                                <div>
                                    <h2>Office Spaces in This Building</h2>
                                    <p>Manage and review your office spaces</p>
                                </div>
                            </div>

                            <span className="owner-building-office-count">
                                {offices.length} Total
                            </span>

                        </div>

                        {offices.length > 0 ? (

                            <div className="owner-building-office-list">

                                {offices.map((office) => {
                                    const officeImage = office.images?.[0]?.image
                                    const status = getOfficePresentation(office).label

                                    return (
                                        <article
                                            className="owner-building-office-card"
                                            key={office.id}
                                        >

                                            <div className="owner-building-office-image">

                                                {officeImage ? (
                                                    <img
                                                        src={getImageUrl(officeImage)}
                                                        alt={`Office ${office.office_number}`}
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

                                                <span className={`owner-building-office-status ${office.status}`}>
                                                    <span></span>
                                                    {status}
                                                </span>

                                            </div>

                                            <div className="owner-building-office-details">

                                                <div className="owner-building-office-title-row">
                                                    <div>
                                                        <span className="owner-building-office-label">
                                                            OFFICE SPACE
                                                        </span>

                                                        <h3>
                                                            Office {office.office_number}
                                                        </h3>
                                                    </div>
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
                                                        `/owner/buildings/${id}/offices/${office.id}`
                                                    )}
                                                >
                                                    View Office Details <span>→</span>
                                                </button>

                                            </div>

                                        </article>
                                    )
                                })}

                            </div>

                        ) : (

                            <div className="owner-building-no-offices">
                                <span>▣</span>
                                <h3>No Office Spaces Yet</h3>
                                <p>
                                    There are no office spaces registered under this building.
                                </p>
                            </div>

                        )}

                    </section>

                </div>

            </main>

            {/* BOTTOM INFORMATION */}

            <section className="owner-building-bottom-grid">

                <div className="owner-building-location-panel">

                    <div className="owner-building-panel-heading">
                        <span className="panel-heading-icon">📍</span>
                        <h2>Location Details</h2>
                    </div>

                    <div className="owner-building-location-content">
                        <div className="owner-building-location-visual">
                            <span>📍</span>
                            <strong>{building.city || building.district || 'Property Location'}</strong>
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
                            <span>Registered property address</span>
                        </div>
                    </div>

                </div>

                <div className="owner-building-overview-banner">

                    <div>
                        <span className="panel-heading-icon">▦</span>
                        <h2>Building Overview</h2>
                        <p>
                            Manage your commercial property and monitor
                            the office spaces registered under it.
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

export default OwnerBuildingDetails
