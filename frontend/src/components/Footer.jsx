import { Link } from 'react-router-dom'
import './Footer.css'

function Footer() {
    return (
        <footer className="footer">
            <div className="footer-container">
                <div className="footer-brand">
                    <Link to="/" className="footer-logo">
                        <svg
                            className="footer-logo-icon"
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
                        <span>ODesk</span>
                    </Link>

                    <p>
                        Commercial office-space marketplace helping businesses discover
                        available offices and helping property owners manage buildings and rentals.
                    </p>
                </div>

                <div className="footer-column">
                    <h3>Explore Offices</h3>
                    <Link to="/buildings">Browse Buildings</Link>
                    <Link to="/#featured-workspaces">Featured Workspaces</Link>
                    <Link to="/#locations">Explore Locations</Link>
                    <Link to="/#how-it-works">How ODesk Works</Link>
                </div>

                <div className="footer-column">
                    <h3>Owner Services</h3>
                    <Link to="/signup">List Your Property</Link>
                    <Link to="/signin">Owner Sign In</Link>
                    <Link to="/about">About ODesk</Link>
                    <Link to="/contact">Contact</Link>
                </div>

                <div className="footer-column footer-contact">
                    <h3>Support</h3>
                    <a href="mailto:support@odesk.com">support@odesk.com</a>
                    <p>Office Rental Platform</p>
                    <Link to="/contact">Contact Support</Link>
                </div>
            </div>

            <div className="footer-bottom">
                <div className="footer-bottom-inner">
                    <p>© 2026 ODesk. All rights reserved.</p>
                    <span className="footer-tagline">
                        Workspace Discovery &amp; Property Management
                    </span>
                </div>
            </div>
        </footer>
    )
}

export default Footer
