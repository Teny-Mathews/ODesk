
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../../services/api'
import './ChangePassword.css'

function ChangePassword() {
    const navigate = useNavigate()

    const [formData, setFormData] = useState({
        current_password: '',
        new_password: '',
        confirm_password: ''
    })

    const [showPasswords, setShowPasswords] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    function handleChange(e) {
        const { name, value } = e.target

        setFormData({
            ...formData,
            [name]: value
        })

        setError('')
        setSuccess('')
    }

    async function handleSubmit(e) {
        e.preventDefault()

        setError('')
        setSuccess('')

        if (formData.new_password !== formData.confirm_password) {
            setError('New password and confirm password do not match.')
            return
        }

        if (formData.new_password.length < 8) {
            setError('New password must contain at least 8 characters.')
            return
        }

        if (formData.current_password === formData.new_password) {
            setError('New password must be different from the current password.')
            return
        }

        setLoading(true)

        try {
            await api.post('/accounts/change-password/', {
                current_password: formData.current_password,
                new_password: formData.new_password,
                confirm_password: formData.confirm_password
            })

            setSuccess('Password changed successfully!')

            setFormData({
                current_password: '',
                new_password: '',
                confirm_password: ''
            })

            setTimeout(() => {
                navigate('../profile')
            }, 1500)

        } catch (error) {
            console.error('Failed to change password:', error)

            if (error.response?.data) {
                const errors = error.response.data
                const firstError = Object.values(errors).flat()[0]
                setError(firstError || 'Failed to change password.')
            } else {
                setError('Something went wrong. Please try again.')
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="change-password-page">

            {/* Page Header */}
            <div className="change-password-header">
                <div>
                    <h1>Change Password</h1>
                    <p>Update your password to keep your account secure.</p>
                </div>

                <Link
                    to="../profile"
                    className="change-password-back-btn"
                >
                    ← Back to Profile
                </Link>
            </div>

            {/* Card */}
            <div className="change-password-card">

                {/* Card Header */}
                <div className="change-password-card-header">
                    <div className="change-password-icon">
                        🔒
                    </div>

                    <div>
                        <h2>Security Settings</h2>
                        <p>Enter your current password and choose a new one.</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit}>

                    {/* Error */}
                    {error && (
                        <div className="change-password-alert error">
                            {error}
                        </div>
                    )}

                    {/* Success */}
                    {success && (
                        <div className="change-password-alert success">
                            {success}
                        </div>
                    )}

                    {/* Current Password */}
                    <div className="change-password-form-group">
                        <label htmlFor="current_password">
                            Current Password
                        </label>

                        <input
                            type={showPasswords ? 'text' : 'password'}
                            id="current_password"
                            name="current_password"
                            value={formData.current_password}
                            onChange={handleChange}
                            placeholder="Enter current password"
                            required
                        />
                    </div>

                    {/* New Password */}
                    <div className="change-password-form-group">
                        <label htmlFor="new_password">
                            New Password
                        </label>

                        <input
                            type={showPasswords ? 'text' : 'password'}
                            id="new_password"
                            name="new_password"
                            value={formData.new_password}
                            onChange={handleChange}
                            placeholder="Enter new password"
                            required
                        />
                    </div>

                    {/* Confirm Password */}
                    <div className="change-password-form-group">
                        <label htmlFor="confirm_password">
                            Confirm New Password
                        </label>

                        <input
                            type={showPasswords ? 'text' : 'password'}
                            id="confirm_password"
                            name="confirm_password"
                            value={formData.confirm_password}
                            onChange={handleChange}
                            placeholder="Re-enter new password"
                            required
                        />
                    </div>

                    {/* Show Password */}
                    <div className="change-password-show-option">
                        <label>
                            <input
                                type="checkbox"
                                checked={showPasswords}
                                onChange={(e) => setShowPasswords(e.target.checked)}
                            />
                            Show passwords
                        </label>
                    </div>

                    {/* Password Hint */}
                    <div className="change-password-hint">
                        <strong>Password tip</strong>
                        <p>Use at least 8 characters and avoid using an easily guessed password.</p>
                    </div>

                    {/* Actions */}
                    <div className="change-password-actions">

                        <Link
                            to="../profile"
                            className="change-password-cancel-btn"
                        >
                            Cancel
                        </Link>

                        <button
                            type="submit"
                            className="change-password-submit-btn"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <span className="spinner-border spinner-border-sm"></span>
                                    Updating...
                                </>
                            ) : (
                                'Update Password'
                            )}
                        </button>

                    </div>

                </form>

            </div>

        </div>
    )
}

export default ChangePassword
