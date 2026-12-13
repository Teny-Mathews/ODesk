
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import { getMediaUrl } from '../../services/urls'
import { getOfficeRentalPresentation } from '../../utils/rentalPresentation'
import './OwnerBuildings.css'

// =================================
// HELPER FUNCTIONS
// =================================

const getImageUrl = getMediaUrl

function getList(data) {
    if (Array.isArray(data)) return data
    if (Array.isArray(data.results)) return data.results
    if (Array.isArray(data.buildings)) return data.buildings
    if (Array.isArray(data.offices)) return data.offices

    return []
}

function getOfficeStats(offices, rentals) {
    const presentations = offices.map(office =>
        getOfficeRentalPresentation(office, rentals)
    )

    return {
        total: offices.length,
        available: offices.filter(
            office => String(office.status || '').toLowerCase() === 'available'
        ).length,
        rented: presentations.filter(
            (presentation, index) =>
                presentation.phase === 'current' ||
                (offices[index].status === 'rented' && presentation.phase !== 'reserved')
        ).length,
        reserved: presentations.filter(
            presentation => presentation.phase === 'reserved'
        ).length
    }
}

// =================================
// OWNER BUILDINGS
// =================================

function OwnerBuildings() {
    const navigate = useNavigate()

    const [buildings, setBuildings] = useState([])
    const [search, setSearch] = useState('')
    const [cityFilter, setCityFilter] = useState('')
    const [districtFilter, setDistrictFilter] = useState('')
    const [sortBy, setSortBy] = useState('newest')

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    // =================================
    // FETCH BUILDINGS AND OFFICES
    // =================================

    const fetchBuildings = async () => {
        try {
            setLoading(true)
            setError('')

            const [response, rentalResponse] = await Promise.all([
                api.get('/buildings/listcreate'),
                api.get('/rentals/owner-requests/')
            ])

            const rentals = Array.isArray(rentalResponse.data)
                ? rentalResponse.data
                : rentalResponse.data?.results || []

            const buildingList = getList(response.data)

            const buildingsWithDetails = await Promise.all(
                buildingList.map(async (building) => {
                    let officeStats = null

                    // Fetch offices belonging to this building
                    try {
                        const officeResponse = await api.get(
                            `/buildings/${building.id}/offices/`
                        )

                        const offices = getList(officeResponse.data)

                        officeStats = getOfficeStats(offices, rentals)

                    } catch (officeError) {
                        console.error(
                            `Office error for building ${building.id}:`,
                            officeError
                        )
                    }

                    return {
                        ...building,
                        officeStats
                    }
                })
            )

            setBuildings(buildingsWithDetails)

        } catch (err) {
            console.error(
                'Error fetching buildings:',
                err.response?.data || err
            )

            if (err.response?.status === 401) {
                setError('Your session could not be verified. Please try again.')
            } else if (err.response?.status === 403) {
                setError('You do not have permission to view these buildings.')
            } else {
                setError('Failed to load buildings. Please try again.')
            }

        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        Promise.resolve().then(fetchBuildings)
    }, [])

    // =================================
    // FILTER OPTIONS
    // =================================

    const cities = [
        ...new Set(
            buildings
                .map(building => building.city)
                .filter(Boolean)
        )
    ].sort()

    const districts = [
        ...new Set(
            buildings
                .filter(building => (
                    !cityFilter || building.city === cityFilter
                ))
                .map(building => building.district)
                .filter(Boolean)
        )
    ].sort()

    // =================================
    // SEARCH AND FILTER BUILDINGS
    // =================================

    const filteredBuildings = buildings
        .filter((building) => {
            const searchText = search.trim().toLowerCase()

            const searchableFields = [
                building.building_name,
                building.address,
                building.city,
                building.district,
                building.state,
                building.pincode
            ]

            const matchesSearch = !searchText ||
                searchableFields.some(field =>
                    String(field || '')
                        .toLowerCase()
                        .includes(searchText)
                )

            const matchesCity =
                !cityFilter || building.city === cityFilter

            const matchesDistrict =
                !districtFilter || building.district === districtFilter

            return matchesSearch && matchesCity && matchesDistrict
        })
        .sort((a, b) => {
            if (sortBy === 'name') {
                return String(a.building_name || '').localeCompare(
                    String(b.building_name || '')
                )
            }

            if (sortBy === 'oldest') {
                return (a.id || 0) - (b.id || 0)
            }

            return (b.id || 0) - (a.id || 0)
        })

    // =================================
    // SUMMARY STATISTICS
    // =================================

    const allOfficeStatsAvailable = buildings.every(
        building => building.officeStats !== null
    )

    const totalOffices = allOfficeStatsAvailable
        ? buildings.reduce(
            (sum, building) => sum + building.officeStats.total,
            0
        )
        : null

    const availableOffices = allOfficeStatsAvailable
        ? buildings.reduce(
            (sum, building) => sum + building.officeStats.available,
            0
        )
        : null

    const rentedOffices = allOfficeStatsAvailable
        ? buildings.reduce(
            (sum, building) => sum + building.officeStats.rented,
            0
        )
        : null

    const reservedOffices = allOfficeStatsAvailable
        ? buildings.reduce(
            (sum, building) => sum + building.officeStats.reserved,
            0
        )
        : null

    // =================================
    // NAVIGATION
    // =================================

    const handleAddBuilding = () => {
        navigate('/owner/buildings/add')
    }

    const handleViewDetails = (buildingId) => {
        navigate(`/owner/buildings/${buildingId}`)
    }

    // =================================
    // BUILDING HELPERS
    // =================================

    const getBuildingImage = (building) => {
        const images = building.images || []

        if (images.length > 0) {
            return getImageUrl(images[0].image)
        }

        return ''
    }

    const getBuildingAddress = (building) => {
        const address = String(building.address || '').trim()
        const city = String(building.city || '').trim()

        if (!address) return city
        if (!city) return address

        if (address.toLowerCase().includes(city.toLowerCase())) {
            return address
        }

        return `${address}, ${city}`
    }

    // =================================
    // RENDER
    // =================================

    return (
        <div className="owner-buildings-page">

            {/* PAGE HEADER */}

            <div className="owner-buildings-header">

                <div>
                    <p className="owner-buildings-eyebrow">
                        PROPERTY MANAGEMENT
                    </p>

                    <h1>My Buildings</h1>

                    <p className="owner-buildings-subtitle">
                        Manage and monitor all your commercial properties in one place.
                    </p>
                </div>

                <button
                    className="owner-add-building-btn"
                    onClick={handleAddBuilding}
                >
                    <span>+</span>
                    Add Building
                </button>

            </div>

            {/* SUMMARY CARDS */}

            <div className="owner-buildings-stats">

                <div className="owner-stat-card">
                    <div className="owner-stat-icon">▦</div>
                    <div>
                        <h2>{loading ? '...' : buildings.length}</h2>
                        <p>Total Buildings</p>
                    </div>
                </div>

                <div className="owner-stat-card">
                    <div className="owner-stat-icon">▣</div>
                    <div>
                        <h2>
                            {loading ? '...' : totalOffices ?? '—'}
                        </h2>
                        <p>Total Offices</p>
                    </div>
                </div>

                <div className="owner-stat-card">
                    <div className="owner-stat-icon">✓</div>
                    <div>
                        <h2>
                            {loading ? '...' : availableOffices ?? '—'}
                        </h2>
                        <p>Available Offices</p>
                    </div>
                </div>

                <div className="owner-stat-card">
                    <div className="owner-stat-icon">⌂</div>
                    <div>
                        <h2>
                            {loading ? '...' : rentedOffices ?? '—'}
                        </h2>
                        <p>Currently Rented Offices</p>
                        <small>{reservedOffices ?? 0} reserved for future start dates</small>
                    </div>
                </div>

            </div>

            {/* SEARCH AND FILTERS */}

            <div className="owner-buildings-toolbar">

                <div className="owner-buildings-search">
                    <span>⌕</span>

                    <input
                        type="text"
                        placeholder="Search by building name, city or address..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    {search && (
                        <button
                            type="button"
                            onClick={() => setSearch('')}
                        >
                            ×
                        </button>
                    )}
                </div>

                <div className="owner-filter-control">
                    <span>⌖</span>

                    <select
                        value={cityFilter}
                        onChange={(e) => {
                            setCityFilter(e.target.value)
                            setDistrictFilter('')
                        }}
                    >
                        <option value="">All Cities</option>

                        {cities.map(city => (
                            <option key={city} value={city}>
                                {city}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="owner-filter-control">
                    <span>⌖</span>

                    <select
                        value={districtFilter}
                        onChange={(e) => setDistrictFilter(e.target.value)}
                    >
                        <option value="">All Districts</option>

                        {districts.map(district => (
                            <option key={district} value={district}>
                                {district}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="owner-filter-control owner-sort-control">
                    <label>Sort by:</label>

                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                    >
                        <option value="newest">Newest First</option>
                        <option value="oldest">Oldest First</option>
                        <option value="name">Name A-Z</option>
                    </select>
                </div>

            </div>

            {/* RESULT COUNT */}

            {!loading && !error && buildings.length > 0 && (
                <div className="owner-buildings-result-count">
                    Showing {filteredBuildings.length} of {buildings.length} buildings
                </div>
            )}

            {/* LOADING */}

            {loading && (
                <div className="owner-buildings-message">
                    <div className="owner-loading-spinner"></div>
                    <h3>Loading your buildings...</h3>
                    <p>Please wait while we fetch your property information.</p>
                </div>
            )}

            {/* ERROR */}

            {!loading && error && (
                <div className="owner-buildings-message">
                    <div className="owner-message-icon">!</div>
                    <h3>Something went wrong</h3>
                    <p>{error}</p>

                    <button
                        className="owner-empty-add-btn"
                        onClick={fetchBuildings}
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* BUILDING GRID */}

            {!loading && !error && buildings.length > 0 && (

                filteredBuildings.length > 0 ? (

                    <div className="owner-buildings-grid">

                        {filteredBuildings.map((building) => {

                            const buildingImage = getBuildingImage(building)
                            const stats = building.officeStats

                            return (
                                <div
                                    className="owner-building-card"
                                    key={building.id}
                                >

                                    {/* IMAGE */}

                                    <div className="owner-building-image">

                                        {buildingImage ? (
                                            <img
                                                src={buildingImage}
                                                alt={building.building_name}
                                                onError={(e) => {
                                                    e.currentTarget.style.display = 'none'
                                                    e.currentTarget.nextSibling.style.display = 'flex'
                                                }}
                                            />
                                        ) : null}

                                        <div
                                            className="owner-building-placeholder"
                                            style={{
                                                display: buildingImage ? 'none' : 'flex'
                                            }}
                                        >
                                            <span>▦</span>
                                            <p>COMMERCIAL PROPERTY</p>
                                        </div>

                                        <span className="owner-building-image-label">
                                            PROPERTY
                                        </span>

                                    </div>

                                    {/* CARD CONTENT */}

                                    <div className="owner-building-card-content">

                                        <h3>{building.building_name}</h3>

                                        <div className="owner-building-location">
                                            <span>⌖</span>
                                            <p>
                                                {getBuildingAddress(building) || 'Location not provided'}
                                            </p>
                                        </div>

                                        {/* OFFICE STATISTICS */}

                                        <div className="owner-building-office-stats">

                                            <div>
                                                <span>Total Offices</span>
                                                <strong>
                                                    {stats ? stats.total : '—'}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Available</span>
                                                <strong className="available-count">
                                                    {stats ? stats.available : '—'}
                                                </strong>
                                            </div>

                                            <div>
                                                <span>Rented · {stats?.reserved || 0} Reserved</span>
                                                <strong>
                                                    {stats ? stats.rented : '—'}
                                                </strong>
                                            </div>

                                        </div>

                                        {/* FOOTER */}

                                        <div className="owner-building-card-footer">

                                            <button
                                                className="owner-building-view-btn"
                                                onClick={() => handleViewDetails(building.id)}
                                            >
                                                View Building Details
                                                <span>→</span>
                                            </button>

                                        </div>

                                    </div>

                                </div>
                            )
                        })}

                        {/* ADD BUILDING PROMOTION */}


                    </div>

                ) : (

                    <div className="owner-buildings-message">
                        <div className="owner-message-icon">⌕</div>
                        <h3>No buildings found</h3>
                        <p>
                            No buildings match your search or selected filters.
                        </p>

                        <button
                            className="owner-empty-add-btn"
                            onClick={() => {
                                setSearch('')
                                setCityFilter('')
                                setDistrictFilter('')
                            }}
                        >
                            Clear Filters
                        </button>
                    </div>

                )
            )}

            {/* NO BUILDINGS */}

            {!loading && !error && buildings.length === 0 && (

                <div className="owner-buildings-message">

                    <div className="owner-message-icon">▦</div>

                    <h3>No buildings yet</h3>

                    <p>
                        Start by adding your first commercial property to ODesk.
                    </p>

                    <button
                        className="owner-empty-add-btn"
                        onClick={handleAddBuilding}
                    >
                        + Add Your First Building
                    </button>

                </div>
            )}

        </div>
    )
}

export default OwnerBuildings
