
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../services/api'
import { getMediaUrl } from '../../services/urls'
import { getOfficeRentalPresentation } from '../../utils/rentalPresentation'
import './OfficeDetails.css'

const getImageUrl = getMediaUrl

function getOfficeImages(office) {
    const images =
        office?.images ||
        office?.office_images ||
        office?.photos ||
        []

    return Array.isArray(images)
        ? images.map(getImageUrl).filter(Boolean)
        : []
}

function OfficeDetails() {
    const { id, officeId } = useParams()
    const navigate = useNavigate()

    const [office, setOffice] = useState(null)
    const [building, setBuilding] = useState(null)
    const [rentals, setRentals] = useState([])
    const [loading, setLoading] = useState(true)
    const [deleting, setDeleting] = useState(false)
    const [error, setError] = useState('')
    const [deleteError, setDeleteError] = useState('')
    const [statusValue, setStatusValue] = useState('available')
    const [statusSaving, setStatusSaving] = useState(false)
    const [statusError, setStatusError] = useState('')
    const [statusSuccess, setStatusSuccess] = useState('')
    const [activeImage, setActiveImage] = useState(0)

    const fetchOfficeDetails = useCallback(async () => {
        try {
            setLoading(true)
            setError('')

            const [officeResponse, buildingResponse, rentalsResponse] = await Promise.all([
                api.get(`/buildings/${id}/offices/${officeId}/`),
                api.get(`/buildings/detailview/${id}/`),
                api.get('/rentals/owner-requests/')
            ])

            setOffice(officeResponse.data)
            setStatusValue(officeResponse.data.status || 'available')
            setBuilding(buildingResponse.data)
            setRentals(Array.isArray(rentalsResponse.data)
                ? rentalsResponse.data
                : rentalsResponse.data?.results || [])
            setActiveImage(0)

        } catch (err) {
            console.error('Error fetching office details:', err)
            setError('Failed to load office details.')
        } finally {
            setLoading(false)
        }
    }, [id, officeId])

    useEffect(() => {
        Promise.resolve().then(fetchOfficeDetails)
    }, [fetchOfficeDetails])

    const handleStatusUpdate = async (e) => {
        e.preventDefault()
        setStatusSaving(true)
        setStatusError('')
        setStatusSuccess('')

        try {
            const response = await api.patch(
                `/buildings/${id}/offices/${officeId}/status/`,
                { status: statusValue }
            )

            await fetchOfficeDetails()
            setStatusSuccess(response.data.message || 'Office status updated successfully.')
        } catch (err) {
            setStatusError(
                err.response?.data?.error ||
                err.response?.data?.detail ||
                'Unable to update office status.'
            )
        } finally {
            setStatusSaving(false)
        }
    }

    const handleEditOffice = () => {
        navigate(`/owner/buildings/${id}/offices/${officeId}/edit`)
    }

    const handleDeleteOffice = async () => {
        const confirmDelete = window.confirm(
            `Are you sure you want to delete Office ${office.office_number}? This action cannot be undone.`
        )

        if (!confirmDelete) return

        try {
            setDeleting(true)
            setDeleteError('')

            await api.delete(`/buildings/${id}/offices/${officeId}/`)

            alert('Office deleted successfully.')
            navigate('/owner/offices')

        } catch (err) {
            console.error('Error deleting office:', err)

            const errorMessage =
                err.response?.data?.detail ||
                err.response?.data?.error ||
                'Unable to delete this office. It may have existing rental records.'

            setDeleteError(errorMessage)

        } finally {
            setDeleting(false)
        }
    }

    if (loading) {
        return (
            <div className="office-details-page">
                <div className="office-details-loading">
                    Loading office details...
                </div>
            </div>
        )
    }

    if (error || !office) {
        return (
            <div className="office-details-page">
                <div className="office-details-error">
                    <h2>Unable to load office</h2>
                    <p>{error || 'Office not found.'}</p>

                    <button onClick={() => navigate('/owner/offices')}>
                        ← Back to My Offices
                    </button>
                </div>
            </div>
        )
    }

    const officePresentation = getOfficeRentalPresentation(office, rentals)
    const statusLabel = officePresentation.label
    const statusClass = office.status || 'unknown'
    const officeImages = getOfficeImages(office)
    const buildingImages = getOfficeImages(building)
    const heroImage = officeImages[0] || ''
    const currentImage = officeImages[activeImage] || ''

    const monthlyRent = Number(office.monthly_rent || 0)
    const securityDeposit = Number(office.security_deposit || 0)
    const area = Number(office.area_sqft || 0)

    const location = [
        building?.city,
        building?.district,
        building?.state
    ].filter(Boolean).join(', ')

    return (
        <div className="office-details-page">

            {/* Top Header */}
            <div className="office-details-topbar">

                <button
                    className="office-details-back-btn"
                    onClick={() => navigate(`/owner/buildings/${id}`)}
                >
                    ← <span>Back to Building</span>
                </button>

                <div className="office-details-top-actions">
                    <button
                        className="office-details-top-edit"
                        onClick={handleEditOffice}
                    >
                        ✏️ Edit Office
                    </button>

                    <span className={`office-details-status ${statusClass}`}>
                        <span className="office-details-status-dot"></span>
                        {statusLabel}
                    </span>
                </div>

            </div>

            <form className="office-details-status-manager" onSubmit={handleStatusUpdate}>
                <div>
                    <strong>Office availability</strong>
                    <p>
                        {officePresentation.phase === 'reserved'
                            ? `${statusLabel}. Availability is managed by the approved rental.`
                            : office.status === 'rented'
                                ? 'Rented status is managed by rental approval.'
                            : 'Choose whether this office is available or under maintenance.'}
                    </p>
                </div>

                <select
                    aria-label="Office availability status"
                    value={statusValue}
                    onChange={(e) => {
                        setStatusValue(e.target.value)
                        setStatusError('')
                        setStatusSuccess('')
                    }}
                    disabled={statusSaving || office.status === 'rented'}
                >
                    <option value="available">Available</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="rented" disabled>Rented (set by rental approval)</option>
                </select>

                <button
                    type="submit"
                    disabled={
                        statusSaving ||
                        office.status === 'rented' ||
                        statusValue === office.status
                    }
                >
                    {statusSaving ? 'Saving...' : 'Update status'}
                </button>

                {statusError && <p className="office-details-status-error" role="alert">{statusError}</p>}
                {statusSuccess && <p className="office-details-status-success" role="status">{statusSuccess}</p>}
            </form>

            {/* Hero Banner */}
            <section
                className={`office-details-hero ${heroImage ? 'has-image' : ''}`}
                style={
                    heroImage
                        ? { backgroundImage: `linear-gradient(90deg, rgba(16, 41, 31, 0.88), rgba(16, 41, 31, 0.18)), url("${heroImage}")` }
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
                            'Office space in your commercial building'}
                    </p>

                </div>
            </section>

            {/* Summary Cards */}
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
                        <p>Area</p>
                        <h3>{area.toLocaleString('en-IN')} sqft</h3>
                    </div>
                </div>

                <div className="office-details-summary-card">
                    <div className="office-details-summary-icon blue">
                        🏢
                    </div>
                    <div className="office-details-summary-building">
                        <p>Building</p>
                        <h3>{building?.building_name || `Building #${id}`}</h3>
                    </div>
                </div>

            </section>

            {/* Main Content */}
            <section className="office-details-main-grid">

                {/* Office Information */}
                <div className="office-details-panel office-details-information">

                    <div className="office-details-panel-heading">
                        <h2>
                            <span className="office-details-heading-icon">ℹ</span>
                            Office Information
                        </h2>
                    </div>

                    <div className="office-details-info-table">

                        <div className="office-details-info-row">
                            <span>Office Number</span>
                            <strong>{office.office_number}</strong>
                        </div>

                        <div className="office-details-info-row">
                            <span>Status</span>
                            <strong>
                                <span className={`office-details-table-status ${statusClass}`}>
                                    {statusLabel}
                                </span>
                            </strong>
                        </div>

                        <div className="office-details-info-row">
                            <span>Monthly Rent</span>
                            <strong>₹{monthlyRent.toLocaleString('en-IN')}</strong>
                        </div>

                        <div className="office-details-info-row">
                            <span>Security Deposit</span>
                            <strong>₹{securityDeposit.toLocaleString('en-IN')}</strong>
                        </div>

                        <div className="office-details-info-row">
                            <span>Area</span>
                            <strong>{area.toLocaleString('en-IN')} sqft</strong>
                        </div>

                        <div className="office-details-info-row">
                            <span>Created On</span>
                            <strong>
                                {office.created_at
                                    ? new Date(office.created_at).toLocaleDateString('en-IN')
                                    : '—'}
                            </strong>
                        </div>

                        <div className="office-details-info-row description-row">
                            <span>Description</span>
                            <strong>
                                {office.description || 'No description added.'}
                            </strong>
                        </div>

                    </div>
                </div>

                {/* Office Gallery */}
                <div className="office-details-panel office-details-gallery">

                    <div className="office-details-panel-heading">
                        <h2>
                            <span className="office-details-heading-icon">▧</span>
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
                                        key={index}
                                        className={`office-details-thumbnail ${activeImage === index ? 'active' : ''}`}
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
                            <p>Add photos to showcase this office space.</p>
                        </div>
                    )}

                </div>

            </section>

            {/* Bottom Content */}
            <section className="office-details-bottom-grid">

                {/* Building Details */}
                <div className="office-details-panel office-details-building-panel">

                    <div className="office-details-panel-heading">
                        <h2>
                            <span className="office-details-heading-icon">🏢</span>
                            Building Details
                        </h2>
                    </div>

                    {building && (
                        <div className="office-details-building-content">

                            <div className="office-details-building-image">
                                {buildingImages.length > 0 ? (
                                    <img
                                        src={buildingImages[0]}
                                        alt={building.building_name}
                                    />
                                ) : (
                                    <span>🏢</span>
                                )}
                            </div>

                            <div className="office-details-building-info">
                                <h3>{building.building_name}</h3>

                                <p>
                                    <span>📍</span>
                                    {location || building.address || 'Location not available'}
                                </p>

                                {building.address && (
                                    <p className="office-details-building-address">
                                        {building.address}
                                    </p>
                                )}
                            </div>

                            <button
                                className="office-details-view-building-btn"
                                onClick={() => navigate(`/owner/buildings/${id}`)}
                            >
                                View Building <span>→</span>
                            </button>

                        </div>
                    )}

                </div>

                {/* Quick Actions */}
                <div className="office-details-quick-actions">

                    <div className="office-details-panel-heading">
                        <h2>
                            <span className="office-details-heading-icon">▦</span>
                            Quick Actions
                        </h2>
                    </div>

                    <p>Manage this office space</p>

                    <div className="office-details-quick-buttons">

                        <button
                            className="office-details-quick-edit"
                            onClick={handleEditOffice}
                        >
                            ✏️ <span>Edit Office</span>
                        </button>

                        <button
                            className="office-details-quick-delete"
                            onClick={handleDeleteOffice}
                            disabled={deleting}
                        >
                            🗑 <span>{deleting ? 'Deleting...' : 'Delete Office'}</span>
                        </button>

                    </div>

                    {deleteError && (
                        <div className="office-details-delete-error">
                            {deleteError}
                        </div>
                    )}

                </div>

            </section>

        </div>
    )
}

export default OfficeDetails
