
import { Link } from 'react-router-dom'
import './Footer.css'

function Footer() {
    return (
        <footer className="footer">
            <div className="footer-container">

                <div className="footer-main">

                    <div className="footer-brand">
                        <Link to="/" className="footer-logo">
                            ODesk<span>.</span>
                        </Link>

                        <p>
                            Find the perfect workspace for your business.
                            Discover, rent, and manage office spaces
                            with ease.
                        </p>
                    </div>

                    <div className="footer-links">
                        <h3>Quick Links</h3>
                        <Link to="/">Home</Link>
                        <Link to="/register">Register</Link>
                        <Link to="/login">Login</Link>
                    </div>

                    <div className="footer-links">
                        <h3>Workspaces</h3>
                        <a href="/#featured">Explore Offices</a>
                        <a href="/#about">About ODesk</a>
                        <a href="/#contact">Contact Us</a>
                    </div>

                    <div className="footer-contact">
                        <h3>Contact</h3>
                        <p>Kerala, India</p>
                        <p>info@odesk.com</p>
                        <p>+91 00000 00000</p>
                    </div>

                </div>

                <div className="footer-bottom">
                    <p>© 2026 ODesk. All rights reserved.</p>
                    <p>Designed for better workspaces.</p>
                </div>

            </div>
        </footer>
    )
}

export default Footer
