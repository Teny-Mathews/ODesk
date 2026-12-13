import { ReviewStarIcon } from './DashboardIcons'

function ReviewStars({
    rating = 0,
    showValue = false,
    size = 'md',
    label,
}) {
    const value = Math.max(0, Math.min(5, Number(rating) || 0))
    const rounded = Math.round(value)

    return (
        <span
            className={`s5-stars s5-stars-${size}`}
            role="img"
            aria-label={label || `${value} out of 5 stars`}
        >
            {[1, 2, 3, 4, 5].map((star) => (
                <ReviewStarIcon
                    key={star}
                    className={`s5-star ${star <= rounded ? 'is-filled' : ''}`}
                />
            ))}
            {showValue && (
                <span className="s5-stars-value">{value.toFixed(1)}</span>
            )}
        </span>
    )
}

export default ReviewStars
