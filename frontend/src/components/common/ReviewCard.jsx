import {
    BuildingNavIcon,
    OfficeDoorIcon,
} from './DashboardIcons'
import ReviewStars from './ReviewStars'
import { formatDate } from '../../utils/format'

function ReviewCard({
    review,
    variant = 'tenant',
    onEdit,
    onDelete,
    deleting = false,
}) {
    const isBuilding = review.building !== null && review.building !== undefined
    const PropertyIcon = isBuilding ? BuildingNavIcon : OfficeDoorIcon
    const propertyName = review.building_name ||
        (isBuilding ? `Building #${review.building}` : 'Building details unavailable')
    const officeName = review.office_number
        ? `Office ${review.office_number}`
        : review.office_space
            ? `Office #${review.office_space}`
            : ''

    return (
        <article className="s5-review" id={`review-${review.id}`}>
            <header className="s5-review-head">
                <ReviewStars rating={review.rating} showValue />
                <span className="s5-review-date">{formatDate(review.created_at)}</span>
            </header>

            <div className="s5-review-context">
                <span className={`s5-chip ${isBuilding ? 's5-chip-building' : 's5-chip-office'}`}>
                    <PropertyIcon />
                    {isBuilding ? 'Building review' : 'Office review'}
                </span>
                <strong>{propertyName}</strong>
                {!isBuilding && officeName && (
                    <span className="s5-muted">{officeName}</span>
                )}
            </div>

            <p className="s5-review-comment">
                {review.comment || 'No written comment provided.'}
            </p>

            {variant === 'owner' && (
                <footer className="s5-review-owner">
                    <span className="s5-avatar">
                        {(review.reviewer_name || 'T').charAt(0).toUpperCase()}
                    </span>
                    <div>
                        <strong>{review.reviewer_name || `Tenant #${review.reviewer}`}</strong>
                        <span className="s5-muted">
                            Tenant{review.reviewer ? ` #${review.reviewer}` : ''}
                        </span>
                    </div>
                </footer>
            )}

            {variant === 'tenant' && (onEdit || onDelete) && (
                <footer className="s5-review-actions">
                    {onEdit && (
                        <button
                            type="button"
                            className="s5-btn s5-btn-secondary"
                            onClick={() => onEdit(review)}
                        >
                            Edit review
                        </button>
                    )}
                    {onDelete && (
                        <button
                            type="button"
                            className="s5-btn s5-btn-beige"
                            onClick={() => onDelete(review)}
                            disabled={deleting}
                        >
                            {deleting ? 'Deleting…' : 'Delete'}
                        </button>
                    )}
                </footer>
            )}
        </article>
    )
}

export default ReviewCard
