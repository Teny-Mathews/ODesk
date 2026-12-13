
import { useCallback, useEffect, useMemo, useState } from 'react'
import api from '../../services/api'
import './TenantBrowseBuildings.css'
import BuildingCard from '../../components/browse/BuildingCard'
import OfficeCard from '../../components/browse/OfficeCard'

function TenantBrowseBuildings() {
    const [view, setView] = useState('buildings')

    const [buildings, setBuildings] = useState([])
    const [offices, setOffices] = useState([])

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [search, setSearch] = useState('')
    const [maxRent, setMaxRent] = useState('')

    const [touchStartX, setTouchStartX] = useState(null)

    // Get list from different API response formats
    const getList = (data, key) => {
        if (Array.isArray(data)) return data
        if (Array.isArray(data?.results)) return data.results
        if (Array.isArray(data?.[key])) return data[key]
        return []
    }

    // Fetch Buildings or Offices
    const fetchData = useCallback(async () => {
        try {
            setLoading(true)
            setError('')

            if (view === 'buildings') {
                const response = await api.get('/buildings/browse/')
                setBuildings(getList(response.data, 'buildings'))
            } else {
                const response = await api.get('/buildings/offices/browse/')
                setOffices(getList(response.data, 'offices'))
            }
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                err.response?.data?.error ||
                'Unable to load data. Please try again.'
            )
        } finally {
            setLoading(false)
        }
    }, [view])

    useEffect(() => {
        Promise.resolve().then(fetchData)
    }, [fetchData])

    // Get Building Location
    const getBuildingLocation = (building = {}) => {
        return [
            building.address,
            building.city,
            building.district,
            building.state
        ]
            .filter(Boolean)
            .join(', ')
    }

    // Change Buildings / Offices
    const changeView = (nextView) => {
        if (nextView === view) return

        setView(nextView)
        setSearch('')
        setMaxRent('')
        setError('')
    }

    // Swipe Support
    const handleTouchStart = (e) => {
        setTouchStartX(e.touches[0].clientX)
    }

    const handleTouchEnd = (e) => {
        if (touchStartX === null) return

        const difference =
            e.changedTouches[0].clientX - touchStartX

        if (difference < -50) {
            changeView('offices')
        } else if (difference > 50) {
            changeView('buildings')
        }

        setTouchStartX(null)
    }

    // Filter Buildings
    const filteredBuildings = useMemo(() => {
        return buildings.filter((building) => {
            const searchValue = search.toLowerCase().trim()

            const name = (building.building_name || '').toLowerCase()
            const location = getBuildingLocation(building).toLowerCase()

            return name.includes(searchValue) ||
                location.includes(searchValue)
        })
    }, [buildings, search])

    // Filter Offices
    const filteredOffices = useMemo(() => {
        return offices.filter((office) => {
            const searchValue = search.toLowerCase().trim()
            const building = office.building || {}

            const officeNumber = String(
                office.office_number || ''
            ).toLowerCase()

            const buildingName = (
                building.building_name || ''
            ).toLowerCase()

            const location = getBuildingLocation(building).toLowerCase()

            const matchesSearch =
                officeNumber.includes(searchValue) ||
                buildingName.includes(searchValue) ||
                location.includes(searchValue)

            const rent = Number(office.monthly_rent || 0)

            const matchesRent =
                maxRent === '' || rent <= Number(maxRent)

            return matchesSearch && matchesRent
        })
    }, [offices, search, maxRent])

    const resultCount = view === 'buildings'
        ? filteredBuildings.length
        : filteredOffices.length

    return (
        <div className="tenant-browse-page">

            {/* HERO SECTION */}

            <section className="tenant-browse-hero">

                <div className="tenant-browse-hero-content">

                    <span className="tenant-browse-tag">
                        <i className="bi bi-buildings"></i>
                        FIND YOUR WORKSPACE
                    </span>

                    <h1>
                        Discover a Workspace
                        <span>That Works for You.</span>
                    </h1>

                    <p>
                        Explore premium commercial buildings and available
                        office spaces. Find the right place for your
                        business to grow.
                    </p>

                    <div className="tenant-browse-hero-note">
                        <i className="bi bi-check-circle-fill"></i>
                        Find your next business address with ease
                    </div>

                </div>

                <div className="tenant-browse-hero-art">

                    <div className="tenant-hero-orbit orbit-one"></div>
                    <div className="tenant-hero-orbit orbit-two"></div>

                    <div className="tenant-hero-building">
                        <i className="bi bi-buildings"></i>
                    </div>

                </div>

            </section>


            {/* BUILDINGS / OFFICE SLIDER */}

            <section className="tenant-browse-switch-section">

                <div className="tenant-browse-section-heading">

                    <span className="tenant-browse-eyebrow">
                        EXPLORE PROPERTIES
                    </span>

                    <h2>Find Your Ideal Space</h2>

                    <p>
                        Choose what you would like to explore.
                    </p>

                </div>

                <div
                    className="tenant-view-slider"
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                >

                    <div
                        className={`tenant-view-slider-indicator ${view === 'offices' ? 'office-active' : ''
                            }`}
                    />

                    <button
                        type="button"
                        className={`tenant-view-option ${view === 'buildings' ? 'active' : ''
                            }`}
                        onClick={() => changeView('buildings')}
                        aria-pressed={view === 'buildings'}
                    >
                        <i className="bi bi-buildings"></i>
                        <span>Buildings</span>
                    </button>

                    <button
                        type="button"
                        className={`tenant-view-option ${view === 'offices' ? 'active' : ''
                            }`}
                        onClick={() => changeView('offices')}
                        aria-pressed={view === 'offices'}
                    >
                        <i className="bi bi-door-open"></i>
                        <span>Office Spaces</span>
                    </button>

                </div>

            </section>


            {/* SEARCH AND FILTERS */}

            <section className="tenant-browse-search-section">

                <div className="tenant-search-heading">

                    <div>
                        <span className="tenant-browse-eyebrow">
                            SEARCH & FILTER
                        </span>

                        <h3>What are you looking for?</h3>
                    </div>

                    {(search || maxRent) && (
                        <button
                            className="tenant-clear-filters"
                            onClick={() => {
                                setSearch('')
                                setMaxRent('')
                            }}
                        >
                            <i className="bi bi-x-circle"></i>
                            Clear filters
                        </button>
                    )}

                </div>

                <div className="tenant-browse-search-container">

                    <div className="tenant-browse-search-field">

                        <label htmlFor="tenant-browse-search">
                            {view === 'buildings'
                                ? 'Building or location'
                                : 'Office, building or location'}
                        </label>

                        <div className="tenant-search-input-wrap">

                            <i className="bi bi-search"></i>

                            <input
                                id="tenant-browse-search"
                                type="text"
                                placeholder={
                                    view === 'buildings'
                                        ? 'Enter building name, city or district'
                                        : 'Enter office number, building or location'
                                }
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />

                        </div>

                    </div>

                    {view === 'offices' && (
                        <div className="tenant-browse-rent-field">

                            <label htmlFor="tenant-browse-rent">
                                Maximum monthly rent
                            </label>

                            <div className="tenant-rent-select-wrap">

                                <i className="bi bi-currency-rupee"></i>

                                <select
                                    id="tenant-browse-rent"
                                    value={maxRent}
                                    onChange={(e) => setMaxRent(e.target.value)}
                                >
                                    <option value="">Any Price</option>
                                    <option value="10000">Up to â‚¹10,000</option>
                                    <option value="15000">Up to â‚¹15,000</option>
                                    <option value="20000">Up to â‚¹20,000</option>
                                    <option value="30000">Up to â‚¹30,000</option>
                                    <option value="50000">Up to â‚¹50,000</option>
                                </select>

                            </div>

                        </div>
                    )}

                </div>

            </section>


            {/* RESULTS */}

            <section className="tenant-browse-list-section">

                <div className="tenant-browse-list-header">

                    <div>

                        <span className="tenant-browse-eyebrow">
                            YOUR NEXT WORKSPACE
                        </span>

                        <h2>
                            {view === 'buildings'
                                ? 'Available Buildings'
                                : 'Available Office Spaces'}
                        </h2>

                        <p>
                            {view === 'buildings'
                                ? 'Explore commercial properties and their locations.'
                                : 'Browse offices ready for your business.'}
                        </p>

                    </div>

                    <div className="tenant-browse-count">
                        <strong>{resultCount}</strong>

                        <span>
                            {resultCount === 1
                                ? 'Property found'
                                : 'Properties found'}
                        </span>
                    </div>

                </div>


                {/* LOADING */}

                {loading ? (

                    <div className="tenant-browse-loading">

                        <div className="tenant-browse-spinner"></div>

                        <h3>Finding your workspace</h3>

                        <p>
                            Please wait while we load available properties.
                        </p>

                    </div>

                ) : error ? (

                    /* ERROR */

                    <div className="tenant-browse-state">

                        <div className="tenant-state-icon error">
                            <i className="bi bi-exclamation-circle"></i>
                        </div>

                        <h3>We couldn't load the properties</h3>

                        <p>{error}</p>

                        <button onClick={fetchData}>
                            <i className="bi bi-arrow-clockwise"></i>
                            Try Again
                        </button>

                    </div>

                ) : view === 'buildings' ? (

                    /* BUILDING CARDS */

                    filteredBuildings.length > 0 ? (

                        <div className="tenant-browse-grid">

                            {filteredBuildings.map((building) => (
                                <BuildingCard
                                    key={building.id}
                                    building={building}
                                    variant="tenant"
                                    baseUrl="/tenant/buildings"
                                />
                            ))}

                        </div>

                    ) : (

                        <div className="tenant-browse-state">

                            <div className="tenant-state-icon">
                                <i className="bi bi-buildings"></i>
                            </div>

                            <h3>No buildings found</h3>

                            <p>
                                We couldn't find buildings matching your search.
                                Try another building name or location.
                            </p>

                            <button onClick={() => setSearch('')}>
                                Clear Search
                            </button>

                        </div>

                    )

                ) : (

                    /* OFFICE CARDS */

                    filteredOffices.length > 0 ? (

                        <div className="tenant-browse-grid">

                            {filteredOffices.map((office) => (
                                <OfficeCard
                                    key={office.id}
                                    office={office}
                                    variant="tenant"
                                    baseUrl="/tenant/offices"
                                />
                            ))}

                        </div>

                    ) : (

                        <div className="tenant-browse-state">

                            <div className="tenant-state-icon">
                                <i className="bi bi-door-open"></i>
                            </div>

                            <h3>No available offices found</h3>

                            <p>
                                Try changing your search or selecting a
                                higher maximum monthly rent.
                            </p>

                            <button
                                onClick={() => {
                                    setSearch('')
                                    setMaxRent('')
                                }}
                            >
                                Clear Filters
                            </button>

                        </div>

                    )

                )}

            </section>


            {/* BOTTOM INFORMATION */}

            <section className="tenant-browse-footer">

                <div className="tenant-browse-footer-icon">
                    <i className="bi bi-buildings"></i>
                </div>

                <div>
                    <h3>Your next business address starts here.</h3>

                    <p>
                        Explore available workspaces and find a place
                        where your business can grow.
                    </p>
                </div>

                <i className="bi bi-arrow-up-right tenant-footer-arrow"></i>

            </section>

        </div>
    )
}

export default TenantBrowseBuildings
