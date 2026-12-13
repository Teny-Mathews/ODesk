import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import api from '../../services/api'
import ReviewCard from '../../components/common/ReviewCard'
import { EmptyState, ErrorState, InfoNote, LoadingState } from '../../components/common/DataStates'
import {
    BuildingNavIcon,
    CheckCircleIcon,
    OfficeDoorIcon,
    ReviewStarIcon,
} from '../../components/common/DashboardIcons'
import { getTodayDate } from '../../utils/format'
import '../../styles/stage5.css'

const RATING_LABELS = {
    5: 'Excellent',
    4: 'Very good',
    3: 'Good',
    2: 'Fair',
    1: 'Poor',
}

function getReviewKey(review) {
    if (!review) return null
    if (review.building) return `building:${review.building}`
    if (review.office_space) return `office:${review.office_space}`

    return null
}

function buildEligibleTargets(rentals, today) {
    const targets = new Map()

    rentals.forEach((rental) => {
        const status = String(rental.status || '').toLowerCase()

        if (status !== 'approved' && status !== 'completed') return
        if (!rental.start_date || rental.start_date > today) return
        if (status === 'approved' && rental.end_date && today >= rental.end_date) return

        const office = rental.office_space_details || {}
        const building = office.building || {}

        if (office.id) {
            const key = `office:${office.id}`

            if (!targets.has(key)) {
                targets.set(key, {
                    key,
                    type: 'office',
                    id: office.id,
                    label: office.office_number
                        ? `Office ${office.office_number}`
                        : `Office #${office.id}`,
                    description: building.building_name || 'Office space',
                })
            }
        }

        if (building.id) {
            const key = `building:${building.id}`

            if (!targets.has(key)) {
                targets.set(key, {
                    key,
                    type: 'building',
                    id: building.id,
                    label: building.building_name || `Building #${building.id}`,
                    description: 'Building review',
                })
            }
        }
    })

    return Array.from(targets.values()).sort((first, second) => {
        if (first.type !== second.type) {
            return first.type === 'building' ? -1 : 1
        }

        return first.label.localeCompare(second.label)
    })
}

const EMPTY_FORM = {
    targetKey: '',
    rating: 5,
    comment: '',
}

function TenantReviews() {
    const [reviews, setReviews] = useState([])
    const [rentals, setRentals] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [rentalsError, setRentalsError] = useState('')
    const [success, setSuccess] = useState('')
    const [formOpen, setFormOpen] = useState(false)
    const [editingReview, setEditingReview] = useState(null)
    const [form, setForm] = useState(EMPTY_FORM)
    const [saving, setSaving] = useState(false)
    const [deletingId, setDeletingId] = useState(null)

    const requestRef = useRef(0)

    const load = useCallback(async () => {
        const requestId = requestRef.current + 1
        requestRef.current = requestId

        setLoading(true)
        setError('')
        setRentalsError('')

        const [reviewsResult, rentalsResult] = await Promise.allSettled([
            api.get('/reviews/'),
            api.get('/rentals/myrentals/'),
        ])

        if (requestRef.current !== requestId) return

        if (reviewsResult.status === 'fulfilled') {
            const data = reviewsResult.value.data
            setReviews(Array.isArray(data) ? data : data.results || [])
        } else {
            setError('Failed to load your reviews.')
        }

        if (rentalsResult.status === 'fulfilled') {
            const data = rentalsResult.value.data
            setRentals(Array.isArray(data) ? data : data.results || [])
        } else {
            setRentals([])
            setRentalsError(
                'Could not load your rentals, so the review form may be limited. Please refresh to try again.'
            )
        }

        setLoading(false)
    }, [])

    useEffect(() => {
        let active = true

        Promise.resolve().then(() => {
            if (active) load()
        })

        return () => {
            active = false
            requestRef.current += 1
        }
    }, [load])

    const reviewedKeys = useMemo(
        () => new Set(reviews.map(getReviewKey).filter(Boolean)),
        [reviews]
    )

    const editingKey = getReviewKey(editingReview)

    const eligibleTargets = useMemo(
        () => buildEligibleTargets(rentals, getTodayDate()),
        [rentals]
    )

    const availableTargets = useMemo(
        () => eligibleTargets.filter(
            (target) => !reviewedKeys.has(target.key) || target.key === editingKey
        ),
        [eligibleTargets, reviewedKeys, editingKey]
    )

    const canReview = availableTargets.length > 0

    const averageRating = reviews.length
        ? (
            reviews.reduce((total, review) => total + Number(review.rating || 0), 0) /
            reviews.length
        ).toFixed(1)
        : '0.0'

    const buildingReviewCount = reviews.filter((review) => review.building).length
    const officeReviewCount = reviews.filter((review) => review.office_space).length

    const openCreateForm = () => {
        if (!canReview) return

        setEditingReview(null)
        setForm({
            targetKey: availableTargets[0].key,
            rating: 5,
            comment: '',
        })
        setFormOpen(true)
        setError('')
        setSuccess('')
    }

    const openEditForm = (review) => {
        setEditingReview(review)
        setForm({
            targetKey: getReviewKey(review) || '',
            rating: Number(review.rating) || 5,
            comment: review.comment || '',
        })
        setFormOpen(true)
        setError('')
        setSuccess('')
    }

    const closeForm = () => {
        setFormOpen(false)
        setEditingReview(null)
        setForm(EMPTY_FORM)
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        setError('')
        setSuccess('')

        const target = eligibleTargets.find((item) => item.key === form.targetKey) ||
            availableTargets.find((item) => item.key === form.targetKey)

        if (!editingReview && !target) {
            setError('Select a building or office to review.')
            return
        }

        const payload = editingReview
            ? {
                building: editingReview.building || null,
                office_space: editingReview.office_space || null,
                rating: Number(form.rating),
                comment: form.comment,
            }
            : {
                building: target.type === 'building' ? target.id : null,
                office_space: target.type === 'office' ? target.id : null,
                rating: Number(form.rating),
                comment: form.comment,
            }

        setSaving(true)

        try {
            if (editingReview) {
                const response = await api.patch(
                    `/reviews/update/${editingReview.id}/`,
                    payload
                )

                setReviews((previous) =>
                    previous.map((review) =>
                        review.id === response.data.id ? response.data : review
                    )
                )
                setSuccess('Review updated successfully.')
            } else {
                const response = await api.post('/reviews/create/', payload)

                setReviews((previous) => [response.data, ...previous])
                setSuccess('Review submitted successfully.')
            }

            closeForm()
        } catch (submitError) {
            const data = submitError.response?.data
            setError(
                data?.error ||
                data?.detail ||
                Object.values(data || {}).flat().join(' ') ||
                'Unable to save your review. Please try again.'
            )
        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async (review) => {
        if (!window.confirm('Delete this review? This cannot be undone.')) {
            return
        }

        setDeletingId(review.id)
        setError('')
        setSuccess('')

        try {
            await api.delete(`/reviews/delete/${review.id}/`)

            setReviews((previous) =>
                previous.filter((item) => item.id !== review.id)
            )
            setSuccess('Review deleted successfully.')

            if (editingReview?.id === review.id) {
                closeForm()
            }
        } catch (deleteError) {
            setError(
                deleteError.response?.data?.error ||
                deleteError.response?.data?.detail ||
                'Unable to delete this review.'
            )
        } finally {
            setDeletingId(null)
        }
    }

    return (
        <div className="s5-page">
            <header className="s5-header">
                <div>
                    <span className="s5-eyebrow">Tenant workspace</span>
                    <h1>My Reviews</h1>
                    <p>Share feedback on the buildings and offices you have rented.</p>
                </div>

                <div className="s5-header-actions">
                    <button
                        type="button"
                        className="s5-btn s5-btn-primary"
                        onClick={openCreateForm}
                        disabled={!canReview || loading}
                        title={
                            canReview
                                ? 'Write a review'
                                : 'Reviews open once an approved rental has started'
                        }
                    >
                        <ReviewStarIcon />
                        Write a review
                    </button>
                </div>
            </header>

            <div className="s5-stats">
                <div className="s5-stat">
                    <span className="s5-stat-icon"><ReviewStarIcon /></span>
                    <div>
                        <span>Total reviews</span>
                        <strong>{reviews.length}</strong>
                    </div>
                </div>

                <div className="s5-stat">
                    <span className="s5-stat-icon"><ReviewStarIcon /></span>
                    <div>
                        <span>Average rating</span>
                        <strong>{averageRating}</strong>
                    </div>
                </div>

                <div className="s5-stat">
                    <span className="s5-stat-icon"><BuildingNavIcon /></span>
                    <div>
                        <span>Building reviews</span>
                        <strong>{buildingReviewCount}</strong>
                    </div>
                </div>

                <div className="s5-stat">
                    <span className="s5-stat-icon"><OfficeDoorIcon /></span>
                    <div>
                        <span>Office reviews</span>
                        <strong>{officeReviewCount}</strong>
                    </div>
                </div>
            </div>

            {success && (
                <div className="s5-alert" role="status">
                    <CheckCircleIcon />
                    <span>{success}</span>
                </div>
            )}

            {error && (
                <div className="s5-alert s5-alert-error" role="alert">
                    <ReviewStarIcon />
                    <span>{error}</span>
                </div>
            )}

            {rentalsError && <InfoNote>{rentalsError}</InfoNote>}

            {!loading && !rentalsError && !canReview && !editingReview && (
                <InfoNote>
                    {eligibleTargets.length === 0
                        ? 'Reviews open once one of your approved rentals has started.'
                        : 'You have already reviewed all of your eligible buildings and offices.'}
                </InfoNote>
            )}

            {formOpen && (
                <form className="s5-form" onSubmit={handleSubmit}>
                    <h2>{editingReview ? 'Edit review' : 'Write a review'}</h2>
                    <p>
                        {editingReview
                            ? 'Update your rating or feedback. The reviewed property cannot be changed.'
                            : 'Choose a building or office from your eligible rentals.'}
                    </p>

                    <div className="s5-form-grid">
                        <label className="s5-field s5-field-full">
                            Building or office
                            <select
                                value={form.targetKey}
                                onChange={(event) => setForm((previous) => ({
                                    ...previous,
                                    targetKey: event.target.value,
                                }))}
                                disabled={Boolean(editingReview)}
                                required
                            >
                                <option value="" disabled>
                                    Select a building or office
                                </option>
                                {availableTargets.map((target) => (
                                    <option key={target.key} value={target.key}>
                                        {target.type === 'building' ? 'Building' : 'Office'} · {target.label} · {target.description}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <div className="s5-field s5-field-full">
                            Rating
                            <div className="s5-rating-input" role="radiogroup" aria-label="Rating">
                                {[1, 2, 3, 4, 5].map((value) => (
                                    <button
                                        key={value}
                                        type="button"
                                        role="radio"
                                        aria-checked={Number(form.rating) === value}
                                        aria-label={`${value} star${value === 1 ? '' : 's'}`}
                                        className={value <= Number(form.rating) ? 'is-filled' : ''}
                                        onClick={() => setForm((previous) => ({
                                            ...previous,
                                            rating: value,
                                        }))}
                                    >
                                        <ReviewStarIcon />
                                    </button>
                                ))}
                                <span>{RATING_LABELS[Number(form.rating)] || ''}</span>
                            </div>
                        </div>

                        <label className="s5-field s5-field-full">
                            Comment
                            <textarea
                                value={form.comment}
                                onChange={(event) => setForm((previous) => ({
                                    ...previous,
                                    comment: event.target.value,
                                }))}
                                placeholder="Share your experience with this property…"
                                rows={4}
                            />
                            <small>Optional. Keep it helpful and specific.</small>
                        </label>
                    </div>

                    <div className="s5-form-actions">
                        <button
                            type="button"
                            className="s5-btn s5-btn-secondary"
                            onClick={closeForm}
                            disabled={saving}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="s5-btn s5-btn-primary"
                            disabled={saving || !form.targetKey}
                        >
                            {saving
                                ? 'Saving…'
                                : editingReview
                                    ? 'Update review'
                                    : 'Submit review'}
                        </button>
                    </div>
                </form>
            )}

            <div className="s5-panel">
                <div className="s5-panel-head">
                    <div>
                        <h2>Your reviews</h2>
                        <p>Only you can edit or delete the reviews you submitted.</p>
                    </div>
                </div>

                {loading ? (
                    <LoadingState label="Loading your reviews…" />
                ) : error ? (
                    <ErrorState
                        title="Reviews unavailable"
                        message={error}
                        onRetry={load}
                    />
                ) : reviews.length === 0 ? (
                    <EmptyState
                        icon={ReviewStarIcon}
                        title="No reviews yet"
                        message={
                            canReview
                                ? 'Write your first review to share what the property was like.'
                                : 'Reviews open once you have an active or completed rental.'
                        }
                    />
                ) : (
                    <div className="s5-list">
                        {reviews.map((review) => (
                            <ReviewCard
                                key={review.id}
                                review={review}
                                variant="tenant"
                                onEdit={openEditForm}
                                onDelete={handleDelete}
                                deleting={deletingId === review.id}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

export default TenantReviews
