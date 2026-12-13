import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../../services/api'
import { fetchRentedOfficeDetails } from '../../services/rentedOfficeDetails'
import RentalCard from '../../components/tenant/RentalCard'
import './TenantMyRentals.css'

const TABS = [
    { id: 'all', label: 'All' },
    { id: 'pending', label: 'Pending' },
    { id: 'active', label: 'Active' },
    { id: 'past', label: 'Past' },
]

function getStatus(rental) {
    const raw = String(rental?.status || '').toLowerCase()
    const labels = {
        pending: 'Pending',
        approved: 'Approved',
        rejected: 'Rejected',
        cancelled: 'Cancelled',
        completed: 'Completed',
    }
    return {
        raw,
        label: labels[raw] || 'Unknown',
        className: labels[raw] ? raw : 'unknown',
    }
}

function getCategory(rental) {
    const status = getStatus(rental).raw
    if (status === 'pending') return 'pending'
    if (status === 'approved') return 'active'
    if (['rejected', 'cancelled', 'completed'].includes(status)) return 'past'
    return 'all'
}

function getRentalList(data) {
    if (Array.isArray(data)) return data
    if (Array.isArray(data?.results)) return data.results
    return []
}

function TenantMyRentals() {
    const [searchParams, setSearchParams] = useSearchParams()
    const requestedTab = searchParams.get('filter')
    const [rentals, setRentals] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [search, setSearch] = useState('')
    const [cancellingId, setCancellingId] = useState(null)
    const requestIdRef = useRef(0)
    const activeTab = TABS.some((tab) => tab.id === requestedTab)
        ? requestedTab
        : 'all'

    const fetchRentals = useCallback(async () => {
        const requestId = requestIdRef.current + 1
        requestIdRef.current = requestId

        setLoading(true)
        setError('')
        try {
            const response = await api.get('/rentals/myrentals/')
            const rentalList = getRentalList(response.data)

            if (requestId !== requestIdRef.current) return

            // Show the rental list immediately and enrich office media after.
            setRentals(rentalList)
            setLoading(false)

            const rentalsWithOfficeMedia = await Promise.all(rentalList.map(async (rental) => {
                const office = rental.office_space_details || {}
                if (
                    String(rental.status || '').toLowerCase() !== 'approved' ||
                    office.images?.length ||
                    !rental.office_space
                ) return rental

                try {
                    const officeDetails = await fetchRentedOfficeDetails(rental.office_space)
                    if (!officeDetails) return rental
                    return {
                        ...rental,
                        office_space_details: { ...office, ...officeDetails },
                    }
                } catch {
                    // Office media is optional; rental data still renders.
                    return rental
                }
            }))

            if (requestId !== requestIdRef.current) return
            setRentals(rentalsWithOfficeMedia)
        } catch (requestError) {
            if (requestId !== requestIdRef.current) return
            setError(
                requestError.response?.data?.detail ||
                requestError.response?.data?.error ||
                'Your rentals could not be loaded. Please try again.'
            )
        } finally {
            if (requestId === requestIdRef.current) setLoading(false)
        }
    }, [])

    useEffect(() => {
        Promise.resolve().then(fetchRentals)

        return () => {
            // Invalidate in-flight requests so their results are discarded.
            requestIdRef.current += 1
        }
    }, [fetchRentals])

    const visibleRentals = useMemo(() => {
        const query = search.trim().toLowerCase()
        return rentals.filter((rental) => {
            const statusMatches = activeTab === 'all' || getCategory(rental) === activeTab
            const office = rental.office_space_details || {}
            const building = office.building || {}
            const searchable = [
                office.office_number,
                building.building_name,
                building.address,
                building.city,
                building.district,
                building.state,
            ].filter(Boolean).join(' ').toLowerCase()
            return statusMatches && (!query || searchable.includes(query))
        })
    }, [activeTab, rentals, search])

    const countByTab = useMemo(() => Object.fromEntries(
        TABS.map((tab) => [
            tab.id,
            tab.id === 'all'
                ? rentals.length
                : rentals.filter((rental) => getCategory(rental) === tab.id).length,
        ])
    ), [rentals])

    const chooseTab = (tab) => {
        const next = new URLSearchParams(searchParams)
        if (tab === 'all') next.delete('filter')
        else next.set('filter', tab)
        setSearchParams(next, { replace: true })
    }

    const handleCancel = async (rental) => {
        if (getStatus(rental).raw !== 'pending') return
        if (!window.confirm('Cancel this pending rental request?')) return

        setCancellingId(rental.id)
        setError('')
        try {
            await api.post(`/rentals/my-rentals/${rental.id}/cancel/`)
            setRentals((current) => current.map((item) => (
                String(item.id) === String(rental.id)
                    ? { ...item, status: 'cancelled' }
                    : item
            )))
        } catch (requestError) {
            setError(
                requestError.response?.data?.error ||
                requestError.response?.data?.detail ||
                'The rental request could not be cancelled.'
            )
        } finally {
            setCancellingId(null)
        }
    }

    return (
        <main className="tenant-rentals-page">
            <header className="tenant-rentals-header">
                <div>
                    <span className="tenant-rentals-eyebrow">TENANT WORKSPACE</span>
                    <h1>My Rentals</h1>
                    <p>Review your office requests, lease details, and rental history.</p>
                </div>
                <Link className="tenant-rentals-browse-button" to="/tenant/browse-buildings">
                    <i className="bi bi-search" aria-hidden="true"></i>
                    Browse offices
                </Link>
            </header>

            {error && (
                <div className="tenant-rentals-error" role="alert">
                    <span>{error}</span>
                    <button type="button" onClick={fetchRentals} disabled={loading}>Try again</button>
                </div>
            )}

            <section className="tenant-rentals-overview" aria-label="Rental overview">
                <div><span>Total rentals</span><strong>{rentals.length}</strong></div>
                <div><span>Pending requests</span><strong>{countByTab.pending || 0}</strong></div>
                <div><span>Active rentals</span><strong>{countByTab.active || 0}</strong></div>
                <div><span>Past rentals</span><strong>{countByTab.past || 0}</strong></div>
            </section>

            <section className="tenant-rentals-list-section">
                <div className="tenant-rentals-list-heading">
                    <div>
                        <h2>Your rental activity</h2>
                        <p>{visibleRentals.length} {visibleRentals.length === 1 ? 'rental' : 'rentals'}</p>
                    </div>
                    {rentals.length > 0 && (
                        <label className="tenant-rentals-search">
                            <i className="bi bi-search" aria-hidden="true"></i>
                            <span className="visually-hidden">Search rentals</span>
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search building or office"
                            />
                        </label>
                    )}
                </div>

                <div className="tenant-rentals-tabs" role="tablist" aria-label="Filter rentals">
                    {TABS.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === tab.id}
                            className={activeTab === tab.id ? 'active' : ''}
                            onClick={() => chooseTab(tab.id)}
                        >
                            {tab.label}<span>{countByTab[tab.id] || 0}</span>
                        </button>
                    ))}
                </div>

                {loading ? (
                    <div className="tenant-rentals-state" role="status">
                        <span className="tenant-rentals-spinner" aria-hidden="true"></span>
                        <h3>Loading rentals</h3>
                        <p>Your rental information is on its way.</p>
                    </div>
                ) : rentals.length === 0 ? (
                    <div className="tenant-rentals-state">
                        <i className="bi bi-building" aria-hidden="true"></i>
                        <h3>No rentals yet</h3>
                        <p>Rental requests and approved office leases will appear here.</p>
                        <Link className="tenant-rentals-browse-button" to="/tenant/browse-buildings">
                            Explore offices
                        </Link>
                    </div>
                ) : visibleRentals.length === 0 ? (
                    <div className="tenant-rentals-state">
                        <i className="bi bi-search" aria-hidden="true"></i>
                        <h3>No matching rentals</h3>
                        <p>Try another search or select a different rental category.</p>
                    </div>
                ) : (
                    <div className="tenant-rentals-list">
                        {visibleRentals.map((rental) => (
                            <RentalCard
                                key={rental.id}
                                rental={rental}
                                status={getStatus(rental)}
                                onCancel={handleCancel}
                                cancelling={String(cancellingId) === String(rental.id)}
                            />
                        ))}
                    </div>
                )}
            </section>
        </main>
    )
}

export default TenantMyRentals
