import { Link } from 'react-router-dom'
import './Navbar.css'

function Navbar() {
    return (
        <nav className="navbar">
            <div className="navbar-container">

                <Link to="/" className="navbar-logo">
                    ODesk<span>.</span>
                </Link>

                <div className="navbar-links">
                    <Link to="/">Home</Link>
                    <Link to="/#about">About</Link>
                    <Link to="/#contact">Contact</Link>
                </div>

                <div className="navbar-actions">
                    <Link to="/login" className="navbar-login">
                        Login
                    </Link>

                    <Link to="/register" className="navbar-register">
                        Get Started
                    </Link>
                </div>

            </div>
        </nav>
    )
}

export default Navbar