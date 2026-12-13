
import { useCallback, useEffect, useState } from 'react'
import {
    useNavigate,
    useParams,
    useLocation
} from 'react-router-dom'
import api from '../../services/api'
import { fetchRentedOfficeDetails } from '../../services/rentedOfficeDetails'
import { getMediaUrl } from '../../services/urls'
import { getRentalPresentation } from '../../utils/rentalPresentation'
import './TenantOfficeDetails.css'

// IMAGE URL
const getImageUrl = getMediaUrl

// GET IMAGE LIST
function getImageList(data) {
    if (Array.isArray(data)) return data

    return (
        data?.results ||
        data?.images ||
        data?.office_images ||
        data?.building_images ||
        []
    )
}

// GET OFFICE IMAGES
function getOfficeImages(office) {
    const images =
        office?.images ||
        office?.office_images ||
        office?.photos ||
        []

    return getImageList(images)
        .map(getImageUrl)
        .filter(Boolean)
}

// GET BUILDING IMAGES
function getBuildingImages(building) {
    const images =
        building?.images ||
        building?.building_images ||
        building?.photos ||
        []

    return getImageList(images)
        .map(getImageUrl)
        .filter(Boolean)
}

function TenantOfficeDetails() {
    const { id, officeId } = useParams()
    const navigate = useNavigate()
    const location = useLocation()

    const currentOfficeId = officeId || id

    // Check whether the page was opened from an approved rental in My Rentals.
    const [openedFromRented, setOpenedFromRented] = useState(
        location.state?.fromRentedOffices === true
    )

    const [office, setOffice] = useState(null)
    const [rental, setRental] = useState(location.state?.rental || null)
    const [building, setBuilding] = useState(null)
    const [officeImages, setOfficeImages] = useState([])
    const [buildingImages, setBuildingImages] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [activeImage, setActiveImage] = useState(0)

    // FETCH OFFICE DETAILS
    const fetchOfficeDetails = useCallback(async () => {
        try {
            setLoading(true)
            setError('')
            setOffice(null)
            setRental(location.state?.rental || null)
            setBuilding(null)
            setOfficeImages([])
            setBuildingImages([])
            setActiveImage(0)

            let officeData
            let rentedOffice = false

            if (location.state?.fromRentedOffices === true) {
                // Open the rented office endpoint
                officeData = await fetchRentedOfficeDetails(currentOfficeId)

                rentedOffice = true

            } else {
                // First try the available-office endpoint
                try {
                    const officeResponse = await api.get(
                        `/buildings/offices/browse/${currentOfficeId}/`
                    )

                    officeData = officeResponse.data

                } catch {
                    // If the office is not available, try the rented endpoint
                    officeData = await fetchRentedOfficeDetails(currentOfficeId)

                    rentedOffice = true
                }
            }

            setOpenedFromRented(rentedOffice)

            if (!officeData) {
                throw new Error('Office details are unavailable.')
            }

            setOffice(officeData)

            if (rentedOffice) {
                const rentalResponse = await api.get('/rentals/myrentals/')
                const rentals = Array.isArray(rentalResponse.data)
                    ? rentalResponse.data
                    : rentalResponse.data?.results || []
                const currentRental = rentals.find(item =>
                    String(item.office_space) === String(officeData.id) &&
                    item.status?.toLowerCase() === 'approved'
                )
                setRental(currentRental || null)
            }

            // GET BUILDING ID
            const buildingId =
                officeData.building_id ||
                officeData.building?.id ||
                (typeof officeData.building === 'number'
                    ? officeData.building
                    : null)

            // BUILDING DATA MAY ALREADY BE INCLUDED
            let buildingData =
                typeof officeData.building === 'object'
                    ? officeData.building
                    : null

            // FETCH BUILDING DETAILS
            if (buildingId && !buildingData) {
                try {
                    const buildingResponse = await api.get(
                        `/buildings/browse/${buildingId}/`
                    )

                    buildingData = buildingResponse.data

                } catch (buildingError) {
                    console.error(
                        'Error fetching building details:',
                        buildingError.response?.data || buildingError
                    )
                }
            }

            setBuilding(buildingData)

            // USE IMAGES INCLUDED IN OFFICE RESPONSE
            let officeImageList = getOfficeImages(officeData)

            // USE IMAGES INCLUDED IN BUILDING RESPONSE
            let buildingImageList = getBuildingImages(buildingData)

            setOfficeImages(officeImageList)
            setBuildingImages(buildingImageList)

        } catch (err) {
            console.error(
                'Error fetching tenant office details:',
                err.response?.data || err
            )

            setError(
                err.response?.data?.detail ||
                err.response?.data?.error ||
                'Failed to load office details.'
            )

        } finally {
            setLoading(false)
        }
    }, [currentOfficeId, location.state])

    useEffect(() => {
        if (currentOfficeId) {
            Promise.resolve().then(fetchOfficeDetails)
        }
    }, [currentOfficeId, fetchOfficeDetails])

    // BACK BUTTON
    const handleBack = () => {
        if (openedFromRented) {
            navigate('/tenant/my-rentals?filter=active')
        } else {
            navigate('/tenant/browse-buildings')
        }
    }

    // RENT OFFICE
    const handleRentOffice = () => {
        if (!office || openedFromRented) return

        navigate(`/tenant/rent-office/${office.id || currentOfficeId}`)
    }

    // LOADING
    if (loading) {
        return (
            <div className="office-details-page tenant-office-details-page">
                <div className="office-details-loading">
                    Loading office details...
                </div>
            </div>
        )
    }

    // ERROR
    if (error || !office) {
        return (
            <div className="office-details-page tenant-office-details-page">
                <div className="office-details-error">
                    <h2>Unable to load office</h2>

                    <p>{error || 'Office not found.'}</p>

                    <button onClick={handleBack}>
                        ← Back to Offices
                    </button>
                </div>
            </div>
        )
    }

    // OFFICE DATA
    const rentalPresentation = rental
        ? getRentalPresentation(rental, 'Active')
        : null
    const statusLabel = rentalPresentation?.label ||
        office.status?.replace('_', ' ') || 'Unknown'
    const statusClass = office.status || 'unknown'

    const currentImage = officeImages[activeImage] || ''
    const heroImage = officeImages[0] || ''

    const monthlyRent = Number(office.monthly_rent || 0)
    const securityDeposit = Number(office.security_deposit || 0)
    const area = Number(office.area_sqft || 0)

    const buildingName =
        building?.building_name ||
        building?.name ||
        office.building_name ||
        `Building ${office.building_id || ''}`

    const locationText = [
        building?.city || office.city,
        building?.district || office.district,
        building?.state || office.state
    ].filter(Boolean).join(', ')

    const buildingAddress =
        building?.address ||
        office.building_address ||
        office.address ||
        ''

    const isAvailable =
        office.status?.toLowerCase() === 'available'

    return (
        <div className="office-details-page tenant-office-details-page">

            {/* TOP BAR */}
            <div className="office-details-topbar">

                <button
                    className="office-details-back-btn"
                    onClick={handleBack}
                >
                    ←
                    <span>
                        {openedFromRented
                            ? 'Back to My Rentals'
                            : 'Back to Browse Offices'}
                    </span>
                </button>

                <div className="office-details-top-actions">
                    <span className={`office-details-status ${statusClass}`}>
                        <span className="office-details-status-dot"></span>
                        {statusLabel}
                    </span>
                </div>

            </div>

            {/* HERO */}
            <section
                className={`office-details-hero ${heroImage ? 'has-image' : ''}`}
                style={
                    heroImage
                        ? {
                            backgroundImage: `linear-gradient(90deg, rgba(16, 41, 31, 0.88), rgba(16, 41, 31, 0.18)), url("${heroImage}")`
                        }
                        : {}
                }
            >
                <div className="office-details-hero-content">

                    <span className={`office-details-hero-status ${statusClass}`}>
                        <span className="office-details-status-dot"></span>
                        {statusLabel}
                    </span>

                    <h1>Office {office.office_number}</h1>

                    <p>
                        {office.description ||
                            'Explore this office space and its facilities.'}
                    </p>

                </div>
            </section>

            {/* SUMMARY CARDS */}
            <section className="office-details-summary">

                <div className="office-details-summary-card">
                    <div className="office-details-summary-icon blue">
                        ₹
                    </div>

                    <div>
                        <p>Monthly Rent</p>
                        <h3>₹{monthlyRent.toLocaleString('en-IN')}</h3>
                    </div>
                </div>

                <div className="office-details-summary-card">
                    <div className="office-details-summary-icon green">
                        ◈
                    </div>

                    <div>
                        <p>Security Deposit</p>
                        <h3>₹{securityDeposit.toLocaleString('en-IN')}</h3>
                    </div>
                </div>

                <div className="office-details-summary-card">
                    <div className="office-details-summary-icon blue">
                        ⛶
                    </div>

                    <div>
                        <p>Office Area</p>
                        <h3>{area.toLocaleString('en-IN')} sqft</h3>
                    </div>
                </div>

                <div className="office-details-summary-card">
                    <div className="office-details-summary-icon blue">
                        🏢
                    </div>

                    <div className="office-details-summary-building">
                        <p>Building</p>
                        <h3>{buildingName}</h3>
                    </div>
                </div>

            </section>

            {/* MAIN CONTENT */}
            <section className="office-details-main-grid">

                {/* OFFICE INFORMATION */}
                <div className="office-details-panel office-details-information">

                    <div className="office-details-panel-heading">
                        <h2>
                            <span className="office-details-heading-icon">
                                ℹ
                            </span>
                            Office Information
                        </h2>
                    </div>

                    <div className="office-details-info-table">

                        <div className="office-details-info-row">
                            <span>Office Number</span>
                            <strong>{office.office_number || '—'}</strong>
                        </div>

                        <div className="office-details-info-row">
                            <span>Availability</span>

                            <strong>
                                <span className={`office-details-table-status ${statusClass}`}>
                                    {statusLabel}
                                </span>
                            </strong>
                        </div>

                        <div className="office-details-info-row">
                            <span>Monthly Rent</span>
                            <strong>
                                ₹{monthlyRent.toLocaleString('en-IN')}
                            </strong>
                        </div>

                        <div className="office-details-info-row">
                            <span>Security Deposit</span>
                            <strong>
                                ₹{securityDeposit.toLocaleString('en-IN')}
                            </strong>
                        </div>

                        <div className="office-details-info-row">
                            <span>Office Area</span>
                            <strong>
                                {area.toLocaleString('en-IN')} sqft
                            </strong>
                        </div>

                        <div className="office-details-info-row">
                            <span>Building</span>
                            <strong>{buildingName}</strong>
                        </div>

                        <div className="office-details-info-row description-row">
                            <span>Description</span>
                            <strong>
                                {office.description ||
                                    'No description available.'}
                            </strong>
                        </div>

                    </div>
                </div>

                {/* OFFICE GALLERY */}
                <div className="office-details-panel office-details-gallery">

                    <div className="office-details-panel-heading">
                        <h2>
                            <span className="office-details-heading-icon">
                                ▧
                            </span>
                            Office Gallery
                        </h2>

                        <span className="office-details-photo-count">
                            {officeImages.length} Photos
                        </span>
                    </div>

                    {officeImages.length > 0 ? (
                        <div className="office-details-gallery-content">

                            <div className="office-details-gallery-main">
                                <img
                                    src={currentImage}
                                    alt={`Office ${office.office_number}`}
                                />
                            </div>

                            <div className="office-details-gallery-thumbnails">
                                {officeImages.map((image, index) => (
                                    <button
                                        type="button"
                                        key={index}
                                        className={`office-details-thumbnail ${
                                            activeImage === index ? 'active' : ''
                                        }`}
                                        onClick={() => setActiveImage(index)}
                                    >
                                        <img
                                            src={image}
                                            alt={`Office photo ${index + 1}`}
                                        />
                                    </button>
                                ))}
                            </div>

                        </div>
                    ) : (
                        <div className="office-details-gallery-empty">
                            <div>▧</div>
                            <h3>No Office Photos</h3>
                            <p>
                                Photos for this office are not available yet.
                            </p>
                        </div>
                    )}

                </div>

            </section>

            {/* BOTTOM CONTENT */}
            <section className="office-details-bottom-grid">

                {/* BUILDING DETAILS */}
                <div className="office-details-panel office-details-building-panel">

                    <div className="office-details-panel-heading">
                        <h2>
                            <span className="office-details-heading-icon">
                                🏢
                            </span>
                            Building Details
                        </h2>
                    </div>

                    <div className="office-details-building-content">

                        <div className="office-details-building-image">
                            {buildingImages.length > 0 ? (
                                <img
                                    src={buildingImages[0]}
                                    alt={buildingName}
                                />
                            ) : (
                                <span>🏢</span>
                            )}
                        </div>

                        <div className="office-details-building-info">
                            <h3>{buildingName}</h3>

                            <p>
                                <span>📍</span>
                                {locationText ||
                                    buildingAddress ||
                                    'Location not available'}
                            </p>

                            {buildingAddress && (
                                <p className="office-details-building-address">
                                    {buildingAddress}
                                </p>
                            )}
                        </div>

                        {building?.id && (
                            <button
                                className="office-details-view-building-btn"
                                onClick={() => navigate(
                                    `/tenant/buildings/${building.id}`
                                )}
                            >
                                View Building <span>→</span>
                            </button>
                        )}

                    </div>

                </div>

                {/* RENT OFFICE / RENTED OFFICE CARD */}
                <div className="office-details-panel tenant-office-explore">

                    <div className="tenant-office-rent-icon">
                        {openedFromRented ? '✓' : '₹'}
                    </div>

                    <div className="tenant-office-rent-content">

                        <span className="tenant-office-rent-label">
                            {openedFromRented
                                ? 'YOUR WORKSPACE'
                                : 'YOUR NEXT WORKSPACE'}
                        </span>

                        <h2>
                            {openedFromRented
                                ? 'This is your rented office'
                                : 'Ready to rent this office?'}
                        </h2>

                        <p>
                            {openedFromRented
                                ? 'You have an approved rental for this workspace. View its lease and payment information from My Rentals.'
                                : 'Make this workspace yours. Submit a rental request and take the next step towards your new office.'}
                        </p>

                        <div className="tenant-office-rent-price">
                            <strong>
                                ₹{monthlyRent.toLocaleString('en-IN')}
                            </strong>
                            <span>/ month</span>
                        </div>

                        {openedFromRented ? (
                            <button
                                type="button"
                                className="tenant-office-rent-btn"
                                onClick={handleBack}
                            >
                                Back to My Rentals
                                <span>→</span>
                            </button>
                        ) : isAvailable ? (
                            <button
                                type="button"
                                className="tenant-office-rent-btn"
                                onClick={handleRentOffice}
                            >
                                Rent This Office <span>→</span>
                            </button>
                        ) : (
                            <button
                                type="button"
                                className="tenant-office-rent-btn"
                                disabled
                            >
                                Currently Unavailable
                            </button>
                        )}

                    </div>

                </div>

            </section>

        </div>
    )
}

export default TenantOfficeDetails
