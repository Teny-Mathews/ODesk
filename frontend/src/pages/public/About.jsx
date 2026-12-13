import { Link } from 'react-router-dom'
import './About.css'

function About() {
    return (
        <div className="about-page">

            {/* Hero Section */}
            <section className="about-hero">
                <div className="about-hero-content">
                    <span className="about-tag">ABOUT ODESK</span>

                    <h1>
                        Making office rental
                        <span> simple and accessible</span>
                    </h1>

                    <p>
                        ODesk helps businesses discover office spaces,
                        compare options, and connect with owners through
                        a simple and convenient rental platform.
                    </p>

                    <Link to="/buildings" className="about-hero-button">
                        Explore Office Spaces
                    </Link>
                </div>
            </section>

            {/* About Section */}
            <section className="about-intro section-container">
                <div className="about-intro-image">
                    <img
                        src="https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1000&q=80"
                        alt="Modern office workspace"
                    />
                </div>

                <div className="about-intro-content">
                    <span className="about-tag">WHO WE ARE</span>

                    <h2>
                        A smarter way to find your workspace
                    </h2>

                    <p>
                        Finding the right office space is an important
                        decision for every business. Location, rental cost,
                        facilities, and space requirements all matter.
                    </p>

                    <p>
                        ODesk brings these options together in one place,
                        helping tenants discover suitable offices and
                        helping owners manage their rental properties.
                    </p>
                </div>
            </section>

            {/* Mission Section */}
            <section className="about-mission">
                <div className="about-mission-content">
                    <span className="about-tag">OUR MISSION</span>

                    <h2>
                        Connecting businesses with the right spaces
                    </h2>

                    <p>
                        Our mission is to make office renting easier
                        by providing a straightforward platform where
                        tenants can explore spaces and owners can
                        manage rental requests efficiently.
                    </p>
                </div>
            </section>

            {/* What We Offer */}
            <section className="about-offer section-container">
                <div className="about-section-heading">
                    <span className="about-tag">WHAT WE OFFER</span>

                    <h2>Everything in one place</h2>

                    <p>
                        A convenient experience for both tenants
                        and office owners.
                    </p>
                </div>

                <div className="about-offer-grid">
                    <div className="about-offer-card">
                        <div className="about-offer-icon">⌕</div>
                        <h3>Office Discovery</h3>
                        <p>
                            Explore office spaces with useful details
                            to help you find the right workplace.
                        </p>
                    </div>

                    <div className="about-offer-card">
                        <div className="about-offer-icon">◇</div>
                        <h3>Rental Management</h3>
                        <p>
                            Submit rental requests and track your
                            rental journey through your account.
                        </p>
                    </div>

            <div className="about-offer-card">
                        <div className="about-offer-icon">⌂</div>
                        <h3>Owner Dashboard</h3>
                        <p>
                            Manage buildings, offices, and rental
                            requests from one place.
                        </p>
                    </div>
                </div>
            </section>

            {/* Why Choose Us */}
            <section className="about-why">
                <div className="about-why-content">
                    <div className="about-why-text">
                        <span className="about-tag">WHY ODESK</span>

                        <h2>
                            Built for a better rental experience
                        </h2>

                        <p>
                            We focus on making the office rental
                            process clear, convenient, and easy
                            to manage.
                        </p>
                    </div>

                    <div className="about-why-list">
                        <div className="about-why-item">
                            <span>01</span>
                            <div>
                                <h3>Easy to use</h3>
                                <p>
                                    Simple navigation and a
                                    straightforward rental process.
                                </p>
                            </div>
                        </div>

                        <div className="about-why-item">
                            <span>02</span>
                            <div>
                                <h3>Transparent information</h3>
                                <p>
                                    Explore office details, rental
                                    prices, and amenities.
                                </p>
                            </div>
                        </div>

                        <div className="about-why-item">
                            <span>03</span>
                            <div>
                                <h3>Convenient management</h3>
                                <p>
                                    Manage rental activities and
                                    requests through one platform.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="about-cta">
                <h2>Find a space that works for you</h2>

                <p>
                    Discover office spaces and take the next step
                    towards your ideal workplace.
                </p>

                <Link to="/buildings" className="about-cta-button">
                    Browse Office Spaces
                </Link>
            </section>

        </div>
    )
}

export default About