import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import { getMediaUrl as getImageUrl } from '../../services/urls'
import { getOfficeRentalPresentation } from '../../utils/rentalPresentation'
import './MyOffices.css'

function MyOffices() {
    const navigate = useNavigate()

    const [offices, setOffices] = useState([])
    const [rentals, setRentals] = useState([])
    const [buildings, setBuildings] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [showAddModal, setShowAddModal] = useState(false)
    const [selectedBuilding, setSelectedBuilding] = useState('')
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')

    // Fetch buildings and their offices
    const fetchOffices = useCallback(async () => {
        try {
            setLoading(true)
            setError('')

            // Fetch owner's buildings
            const buildingResponse = await api.get('/buildings/listcreate')

            const buildingList = Array.isArray(buildingResponse.data)
                ? buildingResponse.data
                : buildingResponse.data.results || []

            setBuildings(buildingList)

            const rentalResponse = await api.get('/rentals/owner-requests/')
            setRentals(Array.isArray(rentalResponse.data)
                ? rentalResponse.data
                : rentalResponse.data.results || [])

            if (buildingList.length === 0) {
                setOffices([])
                return
            }

            // Fetch offices for each building
            const officeResponses = await Promise.allSettled(
                buildingList.map(building =>
                    api.get(`/buildings/${building.id}/offices/`)
                )
            )

            const allOffices = []

            officeResponses.forEach((result, index) => {
                const building = buildingList[index]

                if (result.status === 'fulfilled') {
                    const officeData = Array.isArray(result.value.data)
                        ? result.value.data
                        : result.value.data.results || []

                    officeData.forEach(office => {
                        allOffices.push({
                            ...office,
                            building_name: building.building_name,
                            building_id: building.id
                        })
                    })
                } else {
                    console.error(
                        `Failed to load offices for ${building.building_name}:`,
                        result.reason.response?.data || result.reason.message
                    )
                }
            })

            setOffices(allOffices)

            // Show a warning if every building's office request failed
            if (
                buildingList.length > 0 &&
                officeResponses.every(result => result.status === 'rejected')
            ) {
                setError('Could not load offices. Please check the browser console for the API error.')
            }

        } catch (err) {
            console.error(
                'My Offices API Error:',
                err.response?.data || err.message
            )

            setError('Failed to load buildings. Please try again.')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        Promise.resolve().then(fetchOffices)
    }, [fetchOffices])

    // Add office navigation
    const handleAddOffice = () => {
        if (!selectedBuilding) return

        navigate(`/owner/buildings/${selectedBuilding}/offices/add`)
    }

    // Statistics
    const availableOffices = offices.filter(
        office => office.status === 'available'
    ).length

    const rentedOffices = offices.filter(office => {
        const presentation = getOfficeRentalPresentation(office, rentals)
        return presentation.phase === 'current' ||
            (office.status === 'rented' && presentation.phase !== 'reserved')
    }).length

    const reservedOffices = offices.filter(
        office => getOfficeRentalPresentation(office, rentals).phase === 'reserved'
    ).length

    const maintenanceOffices = offices.filter(
        office => office.status === 'maintenance'
    ).length

    // Search and filter
    const filteredOffices = offices.filter(office => {
        const search = searchTerm.toLowerCase()

        const matchesSearch =
            (office.office_number || '').toLowerCase().includes(search) ||
            (office.building_name || '').toLowerCase().includes(search) ||
            (office.description || '').toLowerCase().includes(search)

        const matchesStatus =
            statusFilter === 'all' || office.status === statusFilter

        return matchesSearch && matchesStatus
    })

    if (loading) {
        return (
            <div className="my-offices-page">
                <div className="my-offices-loading">
                    <div className="my-offices-spinner"></div>
                    <p>Loading your office spaces...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="my-offices-page">

            {/* Page Header */}
            <div className="my-offices-header">
                <div>
                    <p className="my-offices-eyebrow">PROPERTY MANAGEMENT</p>

                    <h1>My Offices</h1>

                    <p className="my-offices-subtitle">
                        Manage and monitor all your office spaces in one place.
                    </p>
                </div>

                <button
                    className="my-offices-add-btn"
                    onClick={() => setShowAddModal(true)}
                >
                    <span>＋</span>
                    Add Office
                </button>
            </div>

            {/* Error */}
            {error && (
                <div className="my-offices-error">
                    <span>{error}</span>

                    <button onClick={fetchOffices}>
                        Try Again
                    </button>
                </div>
            )}

            {/* Statistics */}
            <div className="my-offices-stats">

                <div className="my-offices-stat-card">
                    <div className="my-offices-stat-icon total">▦</div>

                    <div className="my-offices-stat-info">
                        <p>Total Offices</p>
                        <h2>{offices.length}</h2>
                        <small>Across all buildings</small>
                    </div>
                </div>

                <div className="my-offices-stat-card">
                    <div className="my-offices-stat-icon available">✓</div>

                    <div className="my-offices-stat-info">
                        <p>Available</p>
                        <h2>{availableOffices}</h2>
                        <small>Ready for rental</small>
                    </div>
                </div>

                <div className="my-offices-stat-card">
                    <div className="my-offices-stat-icon rented">⌂</div>

                    <div className="my-offices-stat-info">
                        <p>Rented</p>
                        <h2>{rentedOffices}</h2>
                        <small>Currently occupied · {reservedOffices} reserved for future</small>
                    </div>
                </div>

                <div className="my-offices-stat-card">
                    <div className="my-offices-stat-icon maintenance">⚙</div>

                    <div className="my-offices-stat-info">
                        <p>Maintenance</p>
                        <h2>{maintenanceOffices}</h2>
                        <small>Under maintenance</small>
                    </div>
                </div>

            </div>

            {/* Office Portfolio */}
            <div className="my-offices-list-section">

                <div className="my-offices-list-header">
                    <div>
                        <p className="my-offices-section-label">
                            YOUR PROPERTY PORTFOLIO
                        </p>

                        <h2>All Office Spaces</h2>

                        <p>
                            View and manage offices across your registered buildings.
                        </p>
                    </div>

                    <span className="my-offices-count">
                        {offices.length} {offices.length === 1 ? 'Office' : 'Offices'}
                    </span>
                </div>

                {/* Search and Filter */}
                {offices.length > 0 && (
                    <div className="my-offices-toolbar">

                        <div className="my-offices-search">
                            <span>⌕</span>

                            <input
                                type="text"
                                placeholder="Search by office number or building..."
                                value={searchTerm}
                                onChange={event => setSearchTerm(event.target.value)}
                            />
                        </div>

                        <div className="my-offices-filter">
                            <label htmlFor="office-status-filter">
                                Status
                            </label>

                            <select
                                id="office-status-filter"
                                value={statusFilter}
                                onChange={event => setStatusFilter(event.target.value)}
                            >
                                <option value="all">All Offices</option>
                                <option value="available">Available</option>
                                            <option value="rented">Rented or Reserved</option>
                                <option value="maintenance">Maintenance</option>
                            </select>
                        </div>

                    </div>
                )}

                {/* Office Cards */}
                {filteredOffices.length > 0 ? (

                    <div className="my-offices-grid">

                        {filteredOffices.map(office => {
                            const officeImage = office.images?.[0]?.image
                            const imageUrl = getImageUrl(officeImage)

                            return (
                                <div
                                    className="my-office-card"
                                    key={`${office.building_id}-${office.id}`}
                                >

                                    {/* Office Image */}
                                    <div className="my-office-image">

                                        {imageUrl ? (
                                            <img
                                                src={imageUrl}
                                                alt={`Office ${office.office_number}`}
                                                onError={event => {
                                                    event.currentTarget.style.display = 'none'
                                                    event.currentTarget.nextSibling.style.display = 'flex'
                                                }}
                                            />
                                        ) : null}

                                        <div
                                            className="my-office-image-placeholder"
                                            style={{ display: imageUrl ? 'none' : 'flex' }}
                                        >
                                            <span>⌂</span>
                                            <p>Office image not available</p>
                                        </div>

                                        <span className={`my-office-status ${office.status}`}>
                                            <span className="my-office-status-dot"></span>
                                            {getOfficeRentalPresentation(office, rentals).label}
                                        </span>

                                    </div>

                                    {/* Card Content */}
                                    <div className="my-office-card-content">

                                        <div className="my-office-title-row">
                                            <div>
                                                <p className="my-office-card-label">
                                                    OFFICE SPACE
                                                </p>

                                                <h3>
                                                    Office {office.office_number}
                                                </h3>
                                            </div>

                                            <span className="my-office-area-badge">
                                                {office.area_sqft} sqft
                                            </span>
                                        </div>

                                        {/* Building */}
                                        <div className="my-office-building">
                                            <span className="my-office-building-icon">
                                                ▦
                                            </span>

                                            <div>
                                                <strong>{office.building_name}</strong>
                                                <small>Registered building</small>
                                            </div>
                                        </div>

                                        {/* Details */}
                                        <div className="my-office-details">

                                            <div>
                                                <span>Monthly Rent</span>

                                                <strong>
                                                    ₹{Number(office.monthly_rent || 0).toLocaleString('en-IN')}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Security Deposit</span>

                                                <strong>
                                                    ₹{Number(office.security_deposit || 0).toLocaleString('en-IN')}
                                                </strong>
                                            </div>

                                        </div>

                                        {/* Description */}
                                        {office.description && (
                                            <p className="my-office-description">
                                                {office.description}
                                            </p>
                                        )}

                                        {/* View Details */}
                                        <button
                                            className="my-office-view-btn"
                                            onClick={() => navigate(
                                                `/owner/buildings/${office.building_id}/offices/${office.id}`
                                            )}
                                        >
                                            View Office Details
                                            <span>→</span>
                                        </button>

                                    </div>

                                </div>
                            )
                        })}

                    </div>

                ) : offices.length > 0 ? (

                    <div className="my-offices-empty">
                        <div className="my-offices-empty-icon">⌕</div>

                        <h3>No matching offices found</h3>

                        <p>
                            Try changing your search or selecting a different status.
                        </p>
                    </div>

                ) : (

                    <div className="my-offices-empty">
                        <div className="my-offices-empty-icon">▦</div>

                        <h3>No offices registered yet</h3>

                        <p>
                            Add an office space to one of your buildings to get started.
                        </p>

                        <button
                            className="my-offices-empty-btn"
                            onClick={() => setShowAddModal(true)}
                        >
                            ＋ Add Your First Office
                        </button>
                    </div>

                )}

            </div>

            {/* Add Office Modal */}
            {showAddModal && (
                <div
                    className="my-offices-modal-overlay"
                    onClick={() => setShowAddModal(false)}
                >
                    <div
                        className="my-offices-modal"
                        onClick={event => event.stopPropagation()}
                    >

                        <div className="my-offices-modal-header">
                            <div>
                                <h2>Add Office Space</h2>

                                <p>
                                    Select the building for your new office.
                                </p>
                            </div>

                            <button
                                className="my-offices-modal-close"
                                onClick={() => setShowAddModal(false)}
                            >
                                ×
                            </button>
                        </div>

                        {buildings.length > 0 ? (
                            <>
                                <label htmlFor="office-building-select">
                                    Select Building
                                </label>

                                <select
                                    id="office-building-select"
                                    value={selectedBuilding}
                                    onChange={event => setSelectedBuilding(event.target.value)}
                                >
                                    <option value="">
                                        Choose a building
                                    </option>

                                    {buildings.map(building => (
                                        <option
                                            key={building.id}
                                            value={building.id}
                                        >
                                            {building.building_name}
                                        </option>
                                    ))}
                                </select>

                                <div className="my-offices-modal-actions">
                                    <button
                                        className="my-offices-modal-cancel"
                                        onClick={() => setShowAddModal(false)}
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        className="my-offices-modal-continue"
                                        onClick={handleAddOffice}
                                        disabled={!selectedBuilding}
                                    >
                                        Continue
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="my-offices-no-buildings">
                                <h3>No buildings found</h3>

                                <p>
                                    You need to add a building before creating an office.
                                </p>

                                <button
                                    onClick={() => navigate('/owner/buildings/add')}
                                >
                                    ＋ Add Building
                                </button>
                            </div>
                        )}

                    </div>
                </div>
            )}

        </div>
    )
}

export default MyOffices
