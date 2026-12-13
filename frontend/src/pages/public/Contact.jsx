
import { useState } from 'react'
import './Contact.css'

function Contact() {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        subject: '',
        message: ''
    })

    const [submissionAttempted, setSubmissionAttempted] = useState(false)

    function handleChange(e) {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        })
    }

    function handleSubmit(e) {
        e.preventDefault()
        setSubmissionAttempted(true)
    }

    return (
        <div className="contact-page">

            {/* Hero */}
            <section className="contact-hero">
                <span className="contact-tag">CONTACT ODESK</span>

                <h1>Let's start a conversation</h1>

                <p>
                    Have a question about office spaces or our platform?
                    We're here to help you.
                </p>
            </section>

            {/* Contact Section */}
            <section className="contact-section">

                <div className="contact-info">
                    <span className="contact-tag">GET IN TOUCH</span>

                    <h2>We'd love to hear from you</h2>

                    <p className="contact-info-description">
                        Whether you're looking for an office, managing
                        a property, or need help using ODesk, feel
                        free to reach out.
                    </p>

                    <div className="contact-info-card">
                        <div className="contact-icon">✉</div>
                        <div>
                            <h3>Email</h3>
                            <p>support@odesk.com</p>
                        </div>
                    </div>

                    <div className="contact-info-card">
                        <div className="contact-icon">⌂</div>
                        <div>
                            <h3>Platform</h3>
                            <p>Office Rental Management</p>
                        </div>
                    </div>

                    <div className="contact-info-card">
                        <div className="contact-icon">◷</div>
                        <div>
                            <h3>Support Hours</h3>
                            <p>Monday - Friday</p>
                            <p>9:00 AM - 6:00 PM</p>
                        </div>
                    </div>
                </div>

                {/* Contact Form */}
                <div className="contact-form-container">
                    <h2>Send us a message</h2>

                    <p role="status">
                        Online message submission is currently unavailable.
                        Please email support@odesk.com for assistance.
                    </p>

                    <form onSubmit={handleSubmit} className="contact-form">

                        <div className="contact-form-group">
                            <label htmlFor="name">Full Name</label>
                            <input
                                type="text"
                                id="name"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Enter your name"
                                required
                            />
                        </div>

                        <div className="contact-form-group">
                            <label htmlFor="email">Email Address</label>
                            <input
                                type="email"
                                id="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="Enter your email"
                                required
                            />
                        </div>

                        <div className="contact-form-group">
                            <label htmlFor="subject">Subject</label>
                            <input
                                type="text"
                                id="subject"
                                name="subject"
                                value={formData.subject}
                                onChange={handleChange}
                                placeholder="What is this regarding?"
                                required
                            />
                        </div>

                        <div className="contact-form-group">
                            <label htmlFor="message">Message</label>
                            <textarea
                                id="message"
                                name="message"
                                value={formData.message}
                                onChange={handleChange}
                                placeholder="Write your message here..."
                                rows="5"
                                required
                            />
                        </div>

                        <button type="submit" className="contact-submit-button">
                            Send Message
                        </button>

                        {submissionAttempted && (
                            <p className="contact-info-description" role="alert">
                                Your message was not sent. Please email
                                support@odesk.com directly.
                            </p>
                        )}

                    </form>
                </div>

            </section>
        </div>
    )
}

export default Contact
