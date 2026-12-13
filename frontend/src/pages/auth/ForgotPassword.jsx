import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../services/api'
import './ForgotPassword.css'

function ForgotPassword() {
    const [email, setEmail] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')

    async function handleSubmit(e) {
        e.preventDefault()
        setLoading(true)
        setError('')
        setMessage('')

        try {
            const response = await api.post('/accounts/password/forgot/', {
                email
            })

            setMessage(
                response.data.message ||
                'If an account exists for this email, a password reset link will be sent.'
            )
        } catch (requestError) {
            const data = requestError.response?.data
            const messages = data ? Object.values(data).flat() : []
            setError(
                messages.length
                    ? messages.join(' ')
                    : 'Unable to submit your request. Please try again.'
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="forgot-password-page">
            <div className="forgot-password-card">

                <div className="forgot-password-icon">
                    🔐
                </div>

                <h1>Forgot Password?</h1>

                <p className="forgot-password-description">
                    No worries! Enter your email address and we will help you
                    reset your password.
                </p>

                <form onSubmit={handleSubmit}>

                    <div className="forgot-password-form-group">
                        <label htmlFor="email">Email Address</label>

                        <input
                            type="email"
                            id="email"
                            placeholder="Enter your registered email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="forgot-password-btn"
                        disabled={loading}
                    >
                        {loading ? 'Sending...' : 'Send Reset Link'}
                    </button>

                </form>

                {error && (
                    <p className="forgot-password-error" role="alert">
                        {error}
                    </p>
                )}

                {message && (
                    <p className="forgot-password-message" role="status">
                        {message}
                    </p>
                )}

                <Link to="/signin" className="forgot-password-back">
                    ← Back to Sign In
                </Link>

            </div>
        </div>
    )
}

export default ForgotPassword
