import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../../services/api'
import { getMediaUrl } from '../../services/urls'
import './OfficeDetails.css'

function formatPrice(value) {
    const price = Number(value)
    return Number.isFinite(price) ? price.toLocaleString('en-IN') : 'N/A'
}

function formatStatus(status) {
    return (status || 'unknown')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function OfficeDetails() {
    const { id } = useParams()
    const navigate = useNavigate()
    const [office, setOffice] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [requestMessage, setRequestMessage] = useState('')
    const [checkingAccount, setCheckingAccount] = useState(false)

    useEffect(() => {
        let isCurrent = true

        Promise.resolve()
            .then(() => {
                setOffice(null)
                setLoading(true)
                setError('')
                return api.get(`/buildings/offices/browse/${id}/`)
            })
            .then((response) => {
                if (isCurrent) setOffice(response.data)
            })
            .catch((requestError) => {
                if (!isCurrent) return

                setError(
                    requestError.response?.status === 404
                        ? 'This office is not available or could not be found.'
                        : requestError.response?.data?.detail ||
                            requestError.response?.data?.error ||
                            'Unable to load this office. Please try again.'
                )
            })
            .finally(() => {
                if (isCurrent) setLoading(false)
            })

        return () => {
            isCurrent = false
        }
    }, [id])

    async function handleRequestRental() {
        setRequestMessage('')

        const tenantRentalPath = `/tenant/rent-office/${office.id}`
        const hasTokens = Boolean(
            localStorage.getItem('access_token') ||
            localStorage.getItem('refresh_token')
        )

        if (!hasTokens) {
            navigate(`/signin?next=${encodeURIComponent(tenantRentalPath)}`)
            return
        }

        setCheckingAccount(true)

        try {
            const profileResponse = await api.get('/accounts/profile/')
            const role = profileResponse.data.role

            if (role === 'tenant') {
                navigate(tenantRentalPath)
            } else if (role === 'owner') {
                navigate('/owner/dashboard')
            } else {
                setRequestMessage(
                    'Your account cannot request office rentals. Please sign in with a tenant account.'
                )
            }
        } catch (requestError) {
            setRequestMessage(
                requestError.response?.data?.detail ||
                'Unable to verify your account. Please try again.'
            )
        } finally {
            setCheckingAccount(false)
        }
    }

    if (loading) {
        return (
            <div className="office-not-found" role="status" aria-live="polite">
                <p>Loading office details...</p>
            </div>
        )
    }

    if (!office) {
        return (
            <div className="office-not-found" role="alert">
                <h2>Office unavailable</h2>
                <p>{error || 'Office details are unavailable.'}</p>
                <Link to="/buildings">Browse Buildings</Link>
            </div>
        )
    }

    const building = office.building || {}
    const officeImage = getMediaUrl(office.images?.[0]?.image)
    const status = (office.status || 'unknown').toLowerCase()
    const buildingLocation = [
        building.address,
        building.city,
        building.district,
        building.state,
    ].filter(Boolean).join(', ')
    const buildingDetailsPath = building.id
        ? `/buildings/${building.id}`
        : '/buildings'

    return (
        <div className="office-details-page">

            <div className="office-details-container">

                {/* Back Link */}
                <Link
                    to={buildingDetailsPath}
                    className="office-back-link"
                >
                    â† Back to Building
                </Link>

                {/* Office Details Card */}
                <div className="office-details-card">

                    {/* Office Image */}
                    <div className="office-details-image">
                        {officeImage && (
                            <img
                                src={officeImage}
                                alt={`Office ${office.office_number}`}
                            />
                        )}

                        <span
                            className={`office-status ${status === 'available'
                                ? 'available'
                                : 'rented'
                                }`}
                        >
                            {formatStatus(office.status)}
                        </span>

                    </div>

                    {/* Office Content */}
                    <div className="office-details-content">

                        <h1>Office {office.office_number}</h1>

                        <p className="office-building-name">
                            {building.building_name || 'Building details unavailable'}
                        </p>

                        <p className="office-location">
                            ðŸ“ {buildingLocation || 'Location not provided'}
                        </p>

                        <p className="office-description">
                            {office.description || 'No description provided.'}
                        </p>

                        {/* Office Information */}
                        <div className="office-info-grid">

                            <div className="office-info-item">
                                <span>Office Area</span>
                                <h3>{office.area_sqft ?? 'N/A'} sq.ft</h3>
                            </div>

                            <div className="office-info-item">
                                <span>Monthly Rent</span>
                                <h3>â‚¹{formatPrice(office.monthly_rent)}</h3>
                            </div>

                            <div className="office-info-item">
                                <span>Security Deposit</span>
                                <h3>â‚¹{formatPrice(office.security_deposit)}</h3>
                            </div>

                            <div className="office-info-item">
                                <span>Status</span>
                                <h3>{formatStatus(office.status)}</h3>
                            </div>

                        </div>

                        {Array.isArray(office.amenities) && office.amenities.length > 0 && (
                            <div className="office-info-item">
                                <span>Amenities</span>
                                <h3>{office.amenities.join(', ')}</h3>
                            </div>
                        )}

                        {requestMessage && (
                            <p className="office-description" role="status">
                                {requestMessage}
                            </p>
                        )}

                        {status === 'available' ? (
                            <button
                                className="office-book-button"
                                type="button"
                                onClick={handleRequestRental}
                                disabled={checkingAccount}
                            >
                                {checkingAccount ? 'Checking account...' : 'Request Rental'}
                            </button>
                        ) : (
                            <button
                                className="office-book-button disabled"
                                disabled
                            >
                                Currently Rented
                            </button>
                        )}

                    </div>

                </div>

            </div>

        </div>
    )
}

export default OfficeDetails
