
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../../services/api'
import './SignUp.css'

function SignUp() {
    const navigate = useNavigate()

    const [formData, setFormData] = useState({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        dob: '',
        role: 'tenant',
        password: '',
        confirm_password: ''
    })

    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [loading, setLoading] = useState(false)

    function handleChange(e) {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        })
        setError('')
        setSuccess('')
    }

    async function handleSubmit(e) {
        e.preventDefault()

        if (formData.password.length < 8) {
            setError('Password must be at least 8 characters long.')
            return
        }

        if (formData.password !== formData.confirm_password) {
            setError('Passwords do not match.')
            return
        }

        setError('')
        setSuccess('')
        setLoading(true)

        try {
            const response = await api.post('/accounts/register/', {
                first_name: formData.first_name,
                last_name: formData.last_name,
                email: formData.email,
                phone: formData.phone,
                dob: formData.dob,
                role: formData.role,
                password: formData.password,
                confirm_password: formData.confirm_password
            })

            setSuccess(response.data.message || 'User registered successfully!')

            setTimeout(() => {
                navigate('/signin')
            }, 5000)

        } catch (err) {
            const data = err.response?.data

            if (data) {
                const messages = Object.values(data).flat()
                setError(messages.join(' '))
            } else {
                setError('Unable to connect to the server. Please try again.')
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="signup-page">

            <div className="signup-container">

                <div className="signup-header">
                    <h1>Create your account</h1>
                    <p>Join ODesk and find the perfect workspace for your business.</p>
                </div>

                <form className="signup-form" onSubmit={handleSubmit}>

                    <div className="signup-role-section">
                        <label>Register as</label>

                        <div className="signup-role-options">

                            <button
                                type="button"
                                className={`signup-role-card ${
                                    formData.role === 'tenant' ? 'selected' : ''
                                }`}
                                onClick={() =>
                                    setFormData({ ...formData, role: 'tenant' })
                                }
                            >
                                <span className="signup-role-icon">🏢</span>
                                <strong>Tenant</strong>
                                <small>Find and rent office spaces</small>
                                </button>

                            <button
                                type="button"
                                className={`signup-role-card ${
                                    formData.role === 'owner' ? 'selected' : ''
                                }`}
                                onClick={() =>
                                    setFormData({ ...formData, role: 'owner' })
                                }
                            >
                                <span className="signup-role-icon">🔑</span>
                                <strong>Owner</strong>
                                <small>List and manage your offices</small>
                                </button>

                        </div>
                    </div>

                    <div className="signup-fields-grid">

                        <div className="signup-field">
                            <label>First Name</label>
                            <input
                                type="text"
                                name="first_name"
                                value={formData.first_name}
                                onChange={handleChange}
                                placeholder="First name"
                                required
                            />
                        </div>

                        <div className="signup-field">
                            <label>Last Name</label>
                            <input
                                type="text"
                                name="last_name"
                                value={formData.last_name}
                                onChange={handleChange}
                                placeholder="Last name"
                                required
                            />
                        </div>

                        <div className="signup-field">
                            <label>Email Address</label>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="you@example.com"
                                required
                            />
                        </div>

                        <div className="signup-field">
                            <label>Phone Number</label>
                            <input
                                type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                placeholder="Phone number"
                                required
                            />
                        </div>

                        <div className="signup-field">
            <label>Date of Birth</label>
            <input
                type="date"
                name="dob"
                value={formData.dob}
                onChange={handleChange}
                required
            />
        </div>

        <div className="signup-field">
            <label>Password</label>
            <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Create password"
                required
            />
        </div>

        <div className="signup-field">
            <label>Confirm Password</label>
            <input
                type="password"
                name="confirm_password"
                value={formData.confirm_password}
                onChange={handleChange}
                placeholder="Confirm password"
                required
            />
        </div>

    </div>

    {error && (
        <p className="signup-error-message">
            {error}
        </p>
    )}

    <button type="submit" className="signup-submit-button" disabled={loading}>
        {loading ? 'Creating Account...' : 'Create Account'}
    </button>

    <p className="signup-login-text">
        Already have an account? <Link to="/signin">Sign In</Link>
    </p>

</form>

        </div>

        {success && (
            <div className="signup-success-overlay">
                <div className="signup-success-popup">
                    <div className="signup-success-icon">✓</div>
                    <h2>Registration Successful!</h2>
                    <p>{success}</p>
                    <span>Redirecting to sign in in 5 seconds...</span>
                </div>
            </div>
        )}

    </div>
)
}

export default SignUp
