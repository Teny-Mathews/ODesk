
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import api from '../../services/api'
import './SignIn.css'

function SignIn() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const requestedDestination = searchParams.get('next')
    const tenantRentalDestination = /^\/tenant\/rent-office\/\d+$/.test(
        requestedDestination || ''
    )
        ? requestedDestination
        : null

    const [formData, setFormData] = useState({
        email: '',
        password: ''
    })

    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        })

        setError('')
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        setError('')
        setLoading(true)

        let tokenStorageStarted = false

        try {
            const response = await api.post('/accounts/login/', {
                username: formData.email,
                password: formData.password
            })

            tokenStorageStarted = true
            localStorage.setItem('access_token', response.data.access)
            localStorage.setItem('refresh_token', response.data.refresh)

            // Get logged-in user's profile
            let profileResponse

            try {
                profileResponse = await api.get('/accounts/profile/')
            } catch (profileError) {
                localStorage.removeItem('access_token')
                localStorage.removeItem('refresh_token')

                const data = profileError.response?.data
                const messages = data ? Object.values(data).flat() : []
                setError(
                    messages.length
                        ? messages.join(' ')
                        : 'Unable to load your account profile. Please try again.'
                )
                return
            }

            const role = profileResponse.data.role

            if (role === 'tenant') {
                navigate(tenantRentalDestination || '/tenant/dashboard')
            } else if (role === 'owner') {
                navigate('/owner/dashboard')
            } else {
                localStorage.removeItem('access_token')
                localStorage.removeItem('refresh_token')
                setError('Your account role is not recognized. Please contact support.')
            }

        } catch (err) {
            if (tokenStorageStarted) {
                localStorage.removeItem('access_token')
                localStorage.removeItem('refresh_token')
            }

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
        <div className="signin-page">
            <div className="signin-card">

                <h1>Welcome Back</h1>
                <p className="signin-description">
                    Sign in to your ODesk account
                </p>

                <form onSubmit={handleSubmit}>

                    <div className="signin-form-group">
                        <label htmlFor="email">Email Address</label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            placeholder="Enter your email address"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="signin-form-group">
                        <label htmlFor="password">Password</label>
                        <input
                            type="password"
                            id="password"
                            name="password"
                            placeholder="Enter your password"
                            value={formData.password}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="signin-forgot">
                        <Link to="/forgot-password">
                            Forgot Password?
                        </Link>
                    </div>

                    {error && (
                        <p className="signin-error-message">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="signin-btn"
                        disabled={loading}
                    >
                        {loading ? 'Signing In...' : 'Sign In'}
                    </button>

                </form>

                <p className="signin-register">
                    Don't have an account? <Link to="/signup">Sign Up</Link>
                </p>

            </div>
        </div>
    )
}

export default SignIn
