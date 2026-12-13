import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import api from '../../services/api'
import './ResetPassword.css'

function ResetPassword() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const uid = searchParams.get('uid') || ''
    const token = searchParams.get('token') || ''

    const [formData, setFormData] = useState({
        new_password: '',
        confirm_password: ''
    })

    const [error, setError] = useState('')
    const [message, setMessage] = useState('')
    const [loading, setLoading] = useState(false)

    function handleChange(e) {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        })

        setError('')
        setMessage('')
    }

    async function handleSubmit(e) {
        e.preventDefault()

        if (!uid || !token) {
            setError('This password reset link is invalid or incomplete.')
            return
        }

        if (formData.new_password !== formData.confirm_password) {
            setError('Passwords do not match.')
            return
        }

        setError('')
        setMessage('')
        setLoading(true)

        try {
            const response = await api.post('/accounts/password/reset/', {
                uid,
                token,
                new_password: formData.new_password
            })

            localStorage.removeItem('access_token')
            localStorage.removeItem('refresh_token')

            setMessage(
                response.data.message ||
                'Password reset successfully. Redirecting to sign in...'
            )
            setFormData({
                new_password: '',
                confirm_password: ''
            })

            setTimeout(() => {
                navigate('/signin', { replace: true })
            }, 1500)
        } catch (requestError) {
            const data = requestError.response?.data
            const messages = data ? Object.values(data).flat() : []
            setError(
                messages.length
                    ? messages.join(' ')
                    : 'Unable to reset your password. Please try again.'
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="reset-password-page">

            <div className="reset-password-card">

                <div className="reset-password-icon">
                    🔐
                </div>

                <h1>Reset Password</h1>

                <p className="reset-password-description">
                    Create a new password for your ODesk account.
                </p>

                {!uid || !token ? (
                    <p className="reset-password-error" role="alert">
                        This password reset link is invalid or incomplete.
                    </p>
                ) : (
                    <form onSubmit={handleSubmit}>

                    <div className="reset-password-form-group">
                        <label>New Password</label>
                        <input
                            type="password"
                            name="new_password"
                            value={formData.new_password}
                            onChange={handleChange}
                            placeholder="Enter new password"
                            autoComplete="new-password"
                            required
                        />
                    </div>

                    <div className="reset-password-form-group">
                        <label>Confirm New Password</label>
                        <input
                            type="password"
                            name="confirm_password"
                            value={formData.confirm_password}
                            onChange={handleChange}
                            placeholder="Confirm new password"
                            autoComplete="new-password"
                            required
                        />
                    </div>

                    {error && (
                        <p className="reset-password-error">
                            {error}
                        </p>
                    )}

                    {message && (
                        <p className="reset-password-success">
                            {message}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="reset-password-btn"
                        disabled={loading}
                    >
                        {loading ? 'Updating...' : 'Update Password'}
                    </button>

                    </form>
                )}

                <Link to="/signin" className="reset-password-back">
                    ← Back to Sign In
                </Link>

            </div>

        </div>
    )
}

export default ResetPassword
