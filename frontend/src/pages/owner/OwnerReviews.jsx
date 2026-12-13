import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../../services/api'
import ReviewCard from '../../components/common/ReviewCard'
import ReviewStars from '../../components/common/ReviewStars'
import { EmptyState, ErrorState, LoadingState } from '../../components/common/DataStates'
import {
    BuildingNavIcon,
    OfficeDoorIcon,
    RefreshIcon,
    ReviewStarIcon,
    SearchIcon,
} from '../../components/common/DashboardIcons'
import '../../styles/stage5.css'

const TYPE_TABS = [
    { value: 'all', label: 'All' },
    { value: 'building', label: 'Buildings' },
    { value: 'office', label: 'Offices' },
]

function OwnerReviews() {
    const [searchParams] = useSearchParams()
    const openId = searchParams.get('open')

    const [reviews, setReviews] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [typeFilter, setTypeFilter] = useState('all')
    const [search, setSearch] = useState('')

    const requestRef = useRef(0)

    const fetchReviews = useCallback(async () => {
        const requestId = requestRef.current + 1
        requestRef.current = requestId

        setLoading(true)
        setError('')

        try {
            const response = await api.get('/reviews/')

            if (requestRef.current !== requestId) return

            const data = response.data
            setReviews(Array.isArray(data) ? data : data.results || [])
        } catch {
            if (requestRef.current === requestId) {
                setError('Failed to load reviews.')
            }
        } finally {
            if (requestRef.current === requestId) {
                setLoading(false)
            }
        }
    }, [])

    useEffect(() => {
        let active = true

        Promise.resolve().then(() => {
            if (active) fetchReviews()
        })

        return () => {
            active = false
            requestRef.current += 1
        }
    }, [fetchReviews])

    useEffect(() => {
        if (loading || !openId) return

        const element = document.getElementById(`review-${openId}`)

        if (element) {
            element.scrollIntoView({ block: 'center' })
        }
    }, [loading, openId])

    const counts = useMemo(() => {
        let building = 0
        let office = 0

        reviews.forEach((review) => {
            if (review.building) building += 1
            else if (review.office_space) office += 1
        })

        return { all: reviews.length, building, office }
    }, [reviews])

    const averageRating = reviews.length
        ? (
            reviews.reduce((total, review) => total + Number(review.rating || 0), 0) /
            reviews.length
        ).toFixed(1)
        : '0.0'

    const ratingCounts = useMemo(
        () => [5, 4, 3, 2, 1].map((rating) => ({
            rating,
            count: reviews.filter((review) => Number(review.rating) === rating).length,
        })),
        [reviews]
    )

    const filteredReviews = useMemo(() => {
        const query = search.trim().toLowerCase()

        return reviews.filter((review) => {
            const isBuilding = Boolean(review.building)
            const isOffice = Boolean(review.office_space)

            const matchesType =
                typeFilter === 'all' ||
                (typeFilter === 'building' && isBuilding) ||
                (typeFilter === 'office' && isOffice)

            if (!matchesType) return false
            if (!query) return true

            const haystack = [
                review.reviewer_name,
                review.reviewer,
                review.building_name,
                review.office_number,
                review.comment,
            ]
                .join(' ')
                .toLowerCase()

            return haystack.includes(query)
        })
    }, [reviews, typeFilter, search])

    return (
        <div className="s5-page">
            <header className="s5-header">
                <div>
                    <span className="s5-eyebrow">Owner workspace</span>
                    <h1>Reviews & Ratings</h1>
                    <p>See what tenants think about your buildings and office spaces.</p>
                </div>

                <div className="s5-header-actions">
                    <button
                        type="button"
                        className="s5-btn s5-btn-secondary"
                        onClick={fetchReviews}
                        disabled={loading}
                    >
                        <RefreshIcon />
                        Refresh
                    </button>
                </div>
            </header>

            <div className="s5-stats">
                <div className="s5-stat">
                    <span className="s5-stat-icon"><ReviewStarIcon /></span>
                    <div>
                        <span>Average rating</span>
                        <strong>{averageRating}</strong>
                    </div>
                </div>

                <div className="s5-stat">
                    <span className="s5-stat-icon"><ReviewStarIcon /></span>
                    <div>
                        <span>Total reviews</span>
                        <strong>{counts.all}</strong>
                    </div>
                </div>

                <div className="s5-stat">
                    <span className="s5-stat-icon"><BuildingNavIcon /></span>
                    <div>
                        <span>Building reviews</span>
                        <strong>{counts.building}</strong>
                    </div>
                </div>

                <div className="s5-stat">
                    <span className="s5-stat-icon"><OfficeDoorIcon /></span>
                    <div>
                        <span>Office reviews</span>
                        <strong>{counts.office}</strong>
                    </div>
                </div>
            </div>

            <div className="s5-toolbar">
                <div className="s5-tabs" role="tablist" aria-label="Filter reviews by property type">
                    {TYPE_TABS.map((tab) => (
                        <button
                            key={tab.value}
                            type="button"
                            role="tab"
                            aria-selected={typeFilter === tab.value}
                            className={typeFilter === tab.value ? 'is-active' : ''}
                            onClick={() => setTypeFilter(tab.value)}
                        >
                            {tab.label}
                            <span className="s5-tab-count">{counts[tab.value]}</span>
                        </button>
                    ))}
                </div>

                <div className="s5-filter-group">
                    <label className="s5-search">
                        <SearchIcon />
                        <input
                            type="search"
                            className="s5-input"
                            placeholder="Search tenant, building, comment…"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            aria-label="Search reviews"
                        />
                    </label>
                </div>
            </div>

            <div className="s5-panel">
                <div className="s5-panel-head">
                    <div>
                        <h2>Tenant reviews</h2>
                        <p>
                            {filteredReviews.length} of {reviews.length} review{reviews.length === 1 ? '' : 's'}
                        </p>
                    </div>
                </div>

                {loading ? (
                    <LoadingState label="Loading reviews…" />
                ) : error ? (
                    <ErrorState
                        title="Reviews unavailable"
                        message={error}
                        onRetry={fetchReviews}
                    />
                ) : reviews.length === 0 ? (
                    <EmptyState
                        icon={ReviewStarIcon}
                        title="No reviews yet"
                        message="Reviews from tenants will appear here."
                    />
                ) : (
                    <>
                        <div className="s5-breakdown">
                            <h3>Rating breakdown</h3>
                            {ratingCounts.map((item) => {
                                const percentage = counts.all
                                    ? (item.count / counts.all) * 100
                                    : 0

                                return (
                                    <div className="s5-breakdown-row" key={item.rating}>
                                        <span className="s5-breakdown-label">
                                            <ReviewStars rating={item.rating} size="sm" />
                                        </span>
                                        <span className="s5-breakdown-track">
                                            <span
                                                className="s5-breakdown-fill"
                                                style={{ width: `${percentage}%` }}
                                            />
                                        </span>
                                        <span className="s5-breakdown-count">{item.count}</span>
                                    </div>
                                )
                            })}
                        </div>

                        {filteredReviews.length === 0 ? (
                            <EmptyState
                                icon={SearchIcon}
                                title="No matching reviews"
                                message="Try changing the property filter or search term."
                            />
                        ) : (
                            <div className="s5-list">
                                {filteredReviews.map((review) => (
                                    <ReviewCard
                                        key={review.id}
                                        review={review}
                                        variant="owner"
                                    />
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    )
}

export default OwnerReviews
