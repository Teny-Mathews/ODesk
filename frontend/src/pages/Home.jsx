import { useNavigate } from 'react-router-dom'
import './Home.css'

function Home() {
    const navigate = useNavigate()

    return (
        <div className="home-page">

            {/* Hero Section */}

            <section className="hero-section">
                <div className="hero-container">

                    <div className="hero-content">
                        <p className="hero-tag">YOUR WORKSPACE, YOUR WAY</p>

                        <h1>
                            Find the perfect
                            <span> workspace </span>
                            for your business.
                        </h1>

                        <p className="hero-description">
                            Discover flexible office spaces designed to help
                            your business grow, work better, and achieve more.
                        </p>

                        <div className="hero-buttons">
                            <a href="#featured" className="hero-primary-btn">
                                Explore Office Spaces
                            </a>

                            <a href="#about" className="hero-secondary-btn">
                                Learn More
                            </a>
                        </div>

                        <div className="hero-stats">
                            <div>
                                <h3>Flexible</h3>
                                <p>Rental options</p>
                            </div>

                            <div>
                                <h3>Modern</h3>
                                <p>Workspaces</p>
                            </div>

                            <div>
                                <h3>Simple</h3>
                                <p>Management</p>
                            </div>
                        </div>
                    </div>

                    <div className="hero-visual">
                        <div className="hero-image-card">
                            <img
                                src="https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1000&q=80"
                                alt="Modern office workspace"
                            />

                            <div className="hero-floating-card">
                                <div className="hero-floating-icon">✓</div>
                                <div>
                                    <h4>Find your space</h4>
                                    <p>Work better. Grow faster.</p>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>
            </section>

            {/* Office Search Section */}

            <section className="office-search-section" id="search">
                <div className="office-search-container">

                    <div className="search-heading">
                        <h2>Find your ideal workspace</h2>
                        <p>Search for office spaces that fit your business needs.</p>
                    </div>

                    <div className="office-search-box">

                        <div className="search-field">
                            <label>City</label>
                            <input type="text" placeholder="Enter city" />
                        </div>

                        <div className="search-field">
                            <label>District</label>
                            <input type="text" placeholder="Enter district" />
                        </div>

                        <div className="search-field">
                            <label>Min. Monthly Rent</label>
                            <input type="number" placeholder="₹ Minimum" />
                        </div>

                        <div className="search-field">
                            <label>Max. Monthly Rent</label>
                            <input type="number" placeholder="₹ Maximum" />
                        </div>

                        <button
                            className="office-search-btn"
                            onClick={() => navigate('/login')}
                        >
                            Search Spaces
                        </button>

                    </div>

                </div>
            </section>

            {/* Why Choose ODesk Section */}

            <section className="why-odesk-section" id="about">
                <div className="why-odesk-container">

                    <div className="why-odesk-heading">
                        <p className="section-tag">WHY ODESK</p>
                        <h2>A better way to find your workspace</h2>
                        <p>
                            Everything you need to find, rent, and manage your
                            workspace — all in one place.
                        </p>
                    </div>

                    <div className="feature-cards">

                        <div className="feature-card">
                            <div className="feature-icon">⌂</div>
                            <h3>Flexible Workspaces</h3>
                            <p>
                                Discover office spaces that match your business size,
                                location, and budget.
                            </p>
                        </div>

                        <div className="feature-card">
                            <div className="feature-icon">↗</div>
                            <h3>Easy Rental Process</h3>
                            <p>
                                Browse available offices, send rental requests,
                                and manage your rental journey with ease.
                            </p>
                        </div>

                        <div className="feature-card">
                            <div className="feature-icon">✓</div>
                            <h3>Workspace Management</h3>
                            <p>
                                Keep track of rentals, payments, and maintenance
                                requests through one convenient platform.
                            </p>
                        </div>

                    </div>

                </div>
            </section>

            {/* Featured Office Spaces Section */}

            <section className="featured-section" id="featured">
                <div className="featured-container">

                    <div className="featured-heading">
                        <div>
                            <p className="section-tag">EXPLORE WORKSPACES</p>
                            <h2>Featured Office Spaces</h2>
                            <p>
                                Discover some of our best workspaces for your business.
                            </p>
                        </div>

                        <a href="/register" className="featured-view-all">
                            View All Spaces →
                        </a>
                    </div>

                    <div className="featured-cards">

                        {/* Office Card 1 */}

                        <div className="office-card">
                            <img
                                src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80"
                                alt="Modern private office"
                            />

                            <div className="office-card-content">
                                <p className="office-location">Kochi, Kerala</p>
                                <h3>Modern Private Office</h3>
                                <p className="office-details">
                                    600 sq.ft. · 4-6 people
                                </p>

                                <div className="office-card-bottom">
                                    <div className="office-price">
                                        <h4>₹18,000</h4>
                                        <span>/ month</span>
                                    </div>

                                    <a href="/login" className="office-card-btn">
                                        View Details
                                    </a>
                                </div>
                            </div>
                        </div>

                        {/* Office Card 2 */}

                        <div className="office-card">
                            <img
                                src="https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=800&q=80"
                                alt="Open office workspace"
                            />

                            <div className="office-card-content">
                                <p className="office-location">Calicut, Kerala</p>
                                <h3>Open Workspace</h3>
                                <p className="office-details">
                                    850 sq.ft. · 6-10 people
                                </p>

                                <div className="office-card-bottom">
                                    <div className="office-price">
                                        <h4>₹25,000</h4>
                                        <span>/ month</span>
                                    </div>

                                    <a href="/login" className="office-card-btn">
                                        View Details
                                    </a>
                                </div>
                            </div>
                        </div>

                        {/* Office Card 3 */}

                        <div className="office-card">
                            <img
                                src="https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=800&q=80"
                                alt="Premium business office"
                            />

                            <div className="office-card-content">
                                <p className="office-location">Thrissur, Kerala</p>
                                <h3>Premium Business Office</h3>
                                <p className="office-details">
                                    1200 sq.ft. · 10-15 people
                                </p>

                                <div className="office-card-bottom">
                                    <div className="office-price">
                                        <h4>₹40,000</h4>
                                        <span>/ month</span>
                                    </div>

                                    <a href="/login" className="office-card-btn">
                                        View Details
                                    </a>
                                </div>
                            </div>
                        </div>

                    </div>

                </div>
            </section>

            {/* Contact Section */}

            <section className="contact-section" id="contact">
                <div className="contact-container">

                    <div className="contact-content">
                        <p className="section-tag">GET IN TOUCH</p>

                        <h2>Let's find your perfect workspace</h2>

                        <p>
                            Have questions about renting or managing an office space?
                            We're here to help you find the right workspace for your business.
                        </p>

                        <div className="contact-info">
                            <div className="contact-item">
                                <span>✉</span>
                                <p>info@odesk.com</p>
                            </div>

                            <div className="contact-item">
                                <span>☎</span>
                                <p>+91 00000 00000</p>
                            </div>

                            <div className="contact-item">
                                <span>⌖</span>
                                <p>Kerala, India</p>
                            </div>
                        </div>

                        <a href="mailto:info@odesk.com" className="contact-btn">
                            Contact Us
                        </a>
                    </div>

                </div>
            </section>

        </div>
    )
}

export default Home
