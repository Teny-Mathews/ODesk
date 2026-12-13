import { Link } from 'react-router-dom'

function ODeskBrand({
    to = '/',
    variant = 'light',
    className = '',
    onClick,
}) {
    return (
        <Link
            to={to}
            className={`odesk-brand-link ${variant === 'dark' ? 'odesk-brand-link--dark' : ''} ${className}`.trim()}
            onClick={onClick}
        >
            <svg
                className="odesk-brand-icon"
                viewBox="0 0 60 48"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
            >
                <path
                    d="M3 43V26L15 19V43H3Z"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                />
                <path
                    d="M8 29V34M12 26V31"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                />
                <path
                    d="M15 43V12L29 4L43 12V43"
                    stroke="currentColor"
                    strokeWidth="2.8"
                    strokeLinejoin="round"
                />
                <path
                    d="M43 43V22L55 16V43"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                />
                <path
                    d="M2 43H56"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                />
            </svg>
            <span className="odesk-brand-wordmark">ODesk</span>
        </Link>
    )
}

export default ODeskBrand
