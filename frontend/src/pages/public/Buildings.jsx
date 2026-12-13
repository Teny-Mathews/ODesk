import { useCallback, useEffect, useState } from 'react'
import api from '../../services/api'
import { getMediaUrl } from '../../services/urls'
import BuildingCard from '../../components/browse/BuildingCard'
import './Buildings.css'

function getList(data, key) {
    if (Array.isArray(data)) return data
    if (Array.isArray(data?.results)) return data.results
    if (Array.isArray(data?.[key])) return data[key]
    return []
}

function Buildings() {
    const [buildings, setBuildings] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [search, setSearch] = useState('')
    const [maxRent, setMaxRent] = useState('')

    const fetchBuildings = useCallback(async () => {
        setLoading(true)
        setError('')

        try {
            const [buildingResponse, officeResponse] = await Promise.all([
                api.get('/buildings/browse/'),
                api.get('/buildings/offices/browse/'),
            ])
            const officeStats = new Map()

            getList(officeResponse.data, 'offices').forEach((office) => {
                const buildingId = office.building?.id || office.building
                if (buildingId == null) return

                const stats = officeStats.get(String(buildingId)) || {
                    count: 0,
                    startingPrice: null,
                }
                const rent = Number(office.monthly_rent)

                stats.count += 1
                if (Number.isFinite(rent)) {
                    stats.startingPrice = stats.startingPrice === null
                        ? rent
                        : Math.min(stats.startingPrice, rent)
                }

                officeStats.set(String(buildingId), stats)
            })

            const results = getList(buildingResponse.data, 'buildings')
                .map((building) => {
                    const stats = officeStats.get(String(building.id)) || {
                        count: 0,
                        startingPrice: null,
                    }
                    const images = getList(building.images, 'images')
                    const location = [
                        building.address,
                        building.city,
                        building.district,
                        building.state,
                    ].filter(Boolean).join(', ')

                    return {
                        ...building,
                        location: location || 'Location not provided',
                        image: getMediaUrl(images[0]?.image),
                        offices: stats.count,
                        startingPrice: stats.startingPrice,
                    }
                })

            setBuildings(results)
        } catch (requestError) {
            setError(
                requestError.response?.data?.detail ||
                requestError.response?.data?.error ||
                'Unable to load buildings. Please try again.'
            )
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        Promise.resolve().then(fetchBuildings)
    }, [fetchBuildings])

    const normalizedSearch = search.trim().toLowerCase()
    const filteredBuildings = buildings.filter((building) => {
        const searchableText = [
            building.building_name,
            building.city,
            building.district,
            building.state,
            building.address,
        ].filter(Boolean).join(' ').toLowerCase()
        const matchesLocation = searchableText.includes(normalizedSearch)
        const matchesRent = maxRent === '' || (
            building.startingPrice !== null &&
            building.startingPrice <= Number(maxRent)
        )

        return matchesLocation && matchesRent
    })

    return (
        <div className="buildings-page">

            {/* Hero */}
            <section className="buildings-hero">
                <span className="buildings-tag">OFFICE SPACES</span>

                <h1>Find your perfect workspace</h1>

                <p>
                    Explore professional office buildings and find
                    a space that suits your business needs.
                </p>
            </section>

            {/* Search and Filter */}
            <section className="buildings-search-section">
                <div className="buildings-search-container">

                    <div className="buildings-search-field">
                        <label htmlFor="location-search">Search location or building</label>
                        <input
                            id="location-search"
                            type="text"
                            placeholder="Enter city or building name"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>

                    <div className="buildings-filter-field">
                        <label htmlFor="rent-filter">Maximum starting rent</label>
                        <select
                            id="rent-filter"
                            value={maxRent}
                            onChange={(event) => setMaxRent(event.target.value)}
                        >
                            <option value="">Any Price</option>
                            <option value="15000">Ã¢â€šÂ¹15,000</option>
                            <option value="20000">Ã¢â€šÂ¹20,000</option>
                            <option value="30000">Ã¢â€šÂ¹30,000</option>
                            <option value="50000">Ã¢â€šÂ¹50,000</option>
                        </select>
                    </div>

                </div>
            </section>

            {/* Buildings List */}
            <section className="buildings-list-section">

                <div className="buildings-list-header">
                    <div>
                        <h2>Available Buildings</h2>
                        <p>Explore spaces for your next workplace</p>
                    </div>

                    <span className="buildings-count">
                        {loading ? 'Loading buildings...' : `${filteredBuildings.length} buildings found`}
                    </span>
                </div>

                {loading ? (
                    <div className="buildings-empty" role="status" aria-live="polite">
                        <p>Loading buildings...</p>
                    </div>
                ) : error ? (
                    <div className="buildings-empty" role="alert">
                        <h3>Buildings unavailable</h3>
                        <p>{error}</p>
                        <button
                            type="button"
                            className="building-card-button"
                            onClick={fetchBuildings}
                        >
                            Try Again
                        </button>
                    </div>
                ) : filteredBuildings.length > 0 ? (
                    <div className="buildings-grid">
                        {filteredBuildings.map((building) => (
                            <BuildingCard key={building.id} building={building} />
                        ))}
                    </div>
                ) : (
                    <div className="buildings-empty">
                        <h3>No buildings found</h3>
                        <p>
                            {buildings.length === 0
                                ? 'There are no buildings available to browse right now.'
                                : 'Try changing your location or rent filter.'}
                        </p>
                    </div>
                )}

            </section>
        </div>
    )
}

export default Buildings
