
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../../services/api'
import { getMediaUrl } from '../../services/urls'
import './TenantRentOffice.css'

function getTodayDate() {
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, '0')
    const day = String(today.getDate()).padStart(2, '0')

    return `${year}-${month}-${day}`
}

function formatPrice(value) {
    return Number(value || 0).toLocaleString('en-IN')
}

function getErrorMessage(data) {
    if (!data) return 'Something went wrong. Please try again.'

    if (typeof data === 'string') return data

    if (data.error) return data.error
    if (data.detail) return data.detail

    return Object.values(data)
        .flat()
        .filter(Boolean)
        .join(' ')
        || 'Unable to submit rental request.'
}

const getImageUrl = getMediaUrl

function TenantRentOffice() {
    const { id } = useParams()
    const navigate = useNavigate()

    const [office, setOffice] = useState(null)
    const [building, setBuilding] = useState(null)

    const [startDate, setStartDate] = useState(getTodayDate())

    // Rental duration
    const [durationType, setDurationType] = useState('12')
    const [customDuration, setCustomDuration] = useState('')

    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)

    const fetchOfficeDetails = useCallback(async () => {
        try {
            setLoading(true)
            setError('')
            setOffice(null)
            setBuilding(null)

            const response = await api.get(
                `/buildings/offices/browse/${id}/`
            )

            const officeData = response.data

            setOffice(officeData)

            const buildingId =
                officeData.building_id ||
                officeData.building?.id ||
                (typeof officeData.building === 'number'
                    ? officeData.building
                    : null)

            let buildingData =
                typeof officeData.building === 'object'
                    ? officeData.building
                    : null

            if (buildingId) {
                try {
                    const buildingResponse = await api.get(
                        `/buildings/browse/${buildingId}/`
                    )

                    buildingData = buildingResponse.data
                } catch (buildingError) {
                    console.error(
                        'Error fetching building:',
                        buildingError
                    )
                }
            }

            setBuilding(buildingData)

        } catch (err) {
            console.error('Error loading rental office:', err)

            setError(
                err.response?.data?.detail ||
                err.response?.data?.error ||
                'Unable to load office details.'
            )
        } finally {
            setLoading(false)
        }
    }, [id])

    useEffect(() => {
        Promise.resolve().then(fetchOfficeDetails)
    }, [fetchOfficeDetails])

    const monthlyRent = Number(office?.monthly_rent || 0)
    const securityDeposit = Number(office?.security_deposit || 0)

    // Get the final selected duration
    const months = durationType === 'custom'
        ? Number(customDuration) || 0
        : Number(durationType) || 0

    // Rental calculations
    const totalRent = monthlyRent * months
    const initialAmount = monthlyRent + securityDeposit

    const durationText = months > 0
        ? months % 12 === 0
            ? `${months / 12} ${months / 12 === 1 ? 'Year' : 'Years'}`
            : `${months} Months`
        : 'Select duration'

    const buildingName =
        building?.building_name ||
        office?.building_name ||
        (typeof office?.building === 'object'
            ? office.building?.building_name
            : '') ||
        'Building details unavailable'

    const location = [
        building?.city || office?.city,
        building?.district || office?.district,
        building?.state || office?.state
    ].filter(Boolean).join(', ')

    const isAvailable =
        office?.status?.toLowerCase() === 'available'

    // Handle duration dropdown
    const handleDurationChange = (value) => {
        setDurationType(value)
        setError('')

        if (value !== 'custom') {
            setCustomDuration('')
        }
    }

    // Submit rental request
    const handleSubmit = async (event) => {
        event.preventDefault()

        setError('')

        if (!office) {
            setError('Office details are not available.')
            return
        }

        if (!isAvailable) {
            setError('This office is no longer available.')
            return
        }

        if (!startDate) {
            setError('Please select your rental start date.')
            return
        }

        if (startDate < getTodayDate()) {
            setError('Rental start date cannot be in the past.')
            return
        }

        if (
            !Number.isInteger(months) ||
            months < 1
        ) {
            setError(
                'Please select a valid rental duration of at least 1 month.'
            )
            return
        }

        try {
            setSubmitting(true)

            const rentalData = {
                office_space: office.id || Number(id),
                start_date: startDate,
                duration_months: months
            }

            const response = await api.post(
                '/rentals/request/',
                rentalData
            )

            if (response.status === 201) {
                setSuccess(true)
            }

        } catch (err) {
            console.error('Rental request error:', err)

            setError(
                getErrorMessage(err.response?.data)
            )
        } finally {
            setSubmitting(false)
        }
    }

    // Loading
    if (loading) {
        return (
            <div className="tenant-rent-page">
                <div className="tenant-rent-loading">
                    Loading office details...
                </div>
            </div>
        )
    }

    // Office not found
    if (!office) {
        return (
            <div className="tenant-rent-page">
                <div className="tenant-rent-error-page">
                    <h2>Unable to load office</h2>
                    <p>{error || 'Office not found.'}</p>

                    <button
                        type="button"
                        onClick={() => navigate('/tenant/browse-buildings')}
                    >
                        ← Back to Browse Offices
                    </button>
                </div>
            </div>
        )
    }

    // Success screen
    if (success) {
        return (
            <div className="tenant-rent-page">
                <div className="tenant-rent-success">

                    <div className="tenant-rent-success-icon">
                        ✓
                    </div>

                    <span className="tenant-rent-success-label">
                        REQUEST SUBMITTED
                    </span>

                    <h1>Rental Request Submitted!</h1>

                    <p>
                        Your request for Office {office.office_number}
                        has been submitted successfully. The building
                        owner will review your request.
                    </p>

                    <div className="tenant-rent-success-details">
                        <div>
                            <span>Rental Duration</span>
                            <strong>{durationText}</strong>
                        </div>

                        <div>
                            <span>Start Date</span>
                            <strong>{startDate}</strong>
                        </div>

                        <div>
                            <span>Request Status</span>
                            <strong className="pending-status">
                                Pending
                            </strong>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => navigate('/tenant/my-rentals')}
                    >
                        View My Rentals →
                    </button>

                    <button
                        type="button"
                        className="tenant-rent-secondary-btn"
                        onClick={() => navigate('/tenant/browse-buildings')}
                    >
                        Browse More Offices
                    </button>

                </div>
            </div>
        )
    }

    const officeImage = office.images?.length > 0
        ? getImageUrl(office.images[0])
        : ''

    return (
        <div className="tenant-rent-page">

            {/* HEADER */}
            <div className="tenant-rent-header">

                <button
                    type="button"
                    className="tenant-rent-back-btn"
                    onClick={() => navigate(-1)}
                >
                    ← Back to Office Details
                </button>

                <div className="tenant-rent-heading">
                    <span>OFFICE RENTAL</span>
                    <h1>Rent This Office</h1>
                    <p>
                        Complete the details below to send your rental request
                        to the building owner.
                    </p>
                </div>

            </div>

            {/* MAIN CONTENT */}
            <div className="tenant-rent-layout">

                {/* RENTAL FORM */}
                <div className="tenant-rent-form-card">

                    <div className="tenant-rent-card-heading">
                        <div>
                            <span className="tenant-rent-step">
                                STEP 01
                            </span>

                            <h2>Rental Request Details</h2>

                            <p>
                                Choose when you want to start and how long
                                you plan to rent this office.
                            </p>
                        </div>

                        <div className="tenant-rent-heading-icon">
                            <span>▤</span>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit}>

                        {/* START DATE */}
                        <div className="tenant-rent-form-group">

                            <label htmlFor="rental-start-date">
                                Rental Start Date
                                <span className="required-star">*</span>
                            </label>

                            <input
                                type="date"
                                id="rental-start-date"
                                value={startDate}
                                min={getTodayDate()}
                                onChange={(e) => setStartDate(e.target.value)}
                                required
                            />

                            <small>
                                Select the date from which you want
                                the rental to begin.
                            </small>

                        </div>

                        {/* RENTAL DURATION */}
                        <div className="tenant-rent-form-group">

                            <label htmlFor="rental-duration">
                                Rental Duration
                                <span className="required-star">*</span>
                            </label>

                            <select
                                id="rental-duration"
                                value={durationType}
                                onChange={(e) => handleDurationChange(e.target.value)}
                                required
                            >
                                <option value="6">6 Months</option>
                                <option value="12">12 Months (1 Year)</option>
                                <option value="24">24 Months (2 Years)</option>
                                <option value="36">36 Months (3 Years)</option>
                                <option value="48">48 Months (4 Years)</option>
                                <option value="60">60 Months (5 Years)</option>
                                <option value="custom">Custom Duration</option>
                            </select>

                            <small>
                                Choose a predefined rental period or select
                                Custom Duration.
                            </small>

                        </div>

                        {/* CUSTOM DURATION */}
                        {durationType === 'custom' && (
                            <div className="tenant-rent-form-group">

                                <label htmlFor="custom-duration">
                                    Enter Custom Duration (Months)
                                    <span className="required-star">*</span>
                                </label>

                                <input
                                    type="number"
                                    id="custom-duration"
                                    min="1"
                                    step="1"
                                    placeholder="Example: 18"
                                    value={customDuration}
                                    onChange={(e) => {
                                        setCustomDuration(e.target.value)
                                        setError('')
                                    }}
                                    required
                                />

                                <small>
                                    Enter the number of months. Example:
                                    18 months = 1 year and 6 months.
                                </small>

                            </div>
                        )}

                        {/* SELECTED DURATION */}
                        <div className="tenant-rent-duration-preview">
                            <div>
                                <span>Selected Rental Period</span>
                                <strong>{durationText}</strong>
                            </div>

                            <div className="tenant-rent-duration-icon">
                                ◷
                            </div>
                        </div>

                        {/* ERROR */}
                        {error && (
                            <div className="tenant-rent-error-message">
                                <span>!</span>
                                {error}
                            </div>
                        )}

                        {/* SUBMIT */}
                        <button
                            type="submit"
                            className="tenant-rent-submit-btn"
                            disabled={submitting || !isAvailable}
                        >
                            {submitting
                                ? 'Submitting Request...'
                                : 'Submit Rental Request →'
                            }
                        </button>

                        {!isAvailable && (
                            <p className="tenant-rent-unavailable">
                                This office is currently not available for rent.
                            </p>
                        )}

                        <p className="tenant-rent-form-note">
                            Your request will be sent to the building owner
                            for approval. No payment is collected on this page.
                        </p>

                    </form>

                </div>

                {/* OFFICE SUMMARY */}
                <aside className="tenant-rent-summary">

                    <div className="tenant-rent-summary-heading">
                        <span>YOUR SELECTION</span>
                        <h2>Office Summary</h2>
                    </div>

                    <div className="tenant-rent-office-image">

                        {officeImage ? (
                            <img
                                src={officeImage}
                                alt={`Office ${office.office_number}`}
                            />
                        ) : (
                            <div className="tenant-rent-image-placeholder">
                                🏢
                            </div>
                        )}

                        <span className={`tenant-rent-availability ${isAvailable ? 'available' : 'unavailable'}`}>
                            {isAvailable ? 'Available' : 'Unavailable'}
                        </span>

                    </div>

                    <div className="tenant-rent-office-info">
                        <span>OFFICE SPACE</span>

                        <h3>Office {office.office_number}</h3>

                        <p>{buildingName}</p>

                        {location && (
                            <p className="tenant-rent-location">
                                📍 {location}
                            </p>
                        )}
                    </div>

                    {/* PRICE DETAILS */}
                    <div className="tenant-rent-price-details">

                        <div>
                            <span>Monthly Rent</span>
                            <strong>₹{formatPrice(monthlyRent)}</strong>
                        </div>

                        <div>
                            <span>Security Deposit</span>
                            <strong>₹{formatPrice(securityDeposit)}</strong>
                        </div>

                        <div>
                            <span>Office Area</span>
                            <strong>
                                {formatPrice(office.area_sqft)} sqft
                            </strong>
                        </div>

                        <div>
                            <span>Rental Duration</span>
                            <strong>{months || '—'} Months</strong>
                        </div>

                    </div>

                    {/* RENT CALCULATION */}
                    <div className="tenant-rent-calculation">

                        <span>Estimated Rent for {durationText}</span>

                        <h2>₹{formatPrice(totalRent)}</h2>

                        <p>
                            {formatPrice(monthlyRent)} × {months || 0} months
                        </p>

                    </div>

                    {/* INITIAL AMOUNT */}
                    <div className="tenant-rent-initial-amount">
                        <span>Monthly Rent + Security Deposit</span>
                        <strong>₹{formatPrice(initialAmount)}</strong>
                    </div>

                    {/* SUMMARY NOTE */}
                    <div className="tenant-rent-summary-note">
                        <span>ⓘ</span>
                        <p>
                            This is an estimate for your selected rental period.
                            Final rental terms will be confirmed by the owner.
                        </p>
                    </div>

                </aside>

            </div>

        </div>
    )
}

export default TenantRentOffice
