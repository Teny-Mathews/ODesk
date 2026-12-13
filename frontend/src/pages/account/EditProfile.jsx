
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../../services/api'
import './EditProfile.css'

function EditProfile() {
    const navigate = useNavigate()

    const [formData, setFormData] = useState({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        dob: '',
        username: '',
        role: ''
    })

    const [loading, setLoading] = useState(true)
    const [profileLoaded, setProfileLoaded] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const fetchProfile = useCallback(async () => {
        setLoading(true)
        setError('')

        try {
            const response = await api.get('/accounts/profile/')

            setFormData({
                first_name: response.data.first_name || '',
                last_name: response.data.last_name || '',
                email: response.data.email || '',
                phone: response.data.phone || '',
                dob: response.data.dob || '',
                username: response.data.username || '',
                role: response.data.role || ''
            })
            setProfileLoaded(true)
        } catch (requestError) {
            console.error('Failed to fetch profile:', requestError)
            setProfileLoaded(false)
            setError('Unable to load profile details. Please try again.')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        Promise.resolve().then(fetchProfile)
    }, [fetchProfile])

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

        if (!profileLoaded || saving) return

        setSaving(true)
        setError('')
        setSuccess('')

        const updateData = {
            first_name: formData.first_name,
            last_name: formData.last_name,
            email: formData.email,
            phone: formData.phone,
            dob: formData.dob || null
        }

        try {
            await api.patch('/accounts/profile/update/', updateData)

            setSuccess('Profile updated successfully!')

            setTimeout(() => {
                navigate('../profile')
            }, 1000)

        } catch (error) {
            console.error('Failed to update profile:', error)

            if (error.response?.data) {
                const errors = error.response.data
                const firstError = Object.values(errors).flat()[0]
                setError(firstError || 'Failed to update profile.')
            } else {
                setError('Something went wrong. Please try again.')
            }
        } finally {
            setSaving(false)
        }
    }

    if (loading) {
        return (
            <div className="edit-profile-loading">
                <div className="spinner-border text-primary"></div>
                <p>Loading profile...</p>
            </div>
        )
    }

    if (!profileLoaded) {
        return (
            <div className="edit-profile-page">
                <div className="edit-profile-header">
                    <div>
                        <h1>Edit Profile</h1>
                        <p>Update your personal account information.</p>
                    </div>

                    <Link to="../profile" className="edit-profile-back-btn">
                        â† Back to Profile
                    </Link>
                </div>

                <div className="edit-profile-card">
                    <div className="edit-profile-alert error" role="alert">
                        {error || 'Unable to load profile details.'}
                    </div>
                    <button
                        type="button"
                        className="edit-profile-save-btn"
                        onClick={fetchProfile}
                        disabled={loading}
                    >
                        Retry
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="edit-profile-page">

            {/* Header */}
            <div className="edit-profile-header">
                <div>
                    <h1>Edit Profile</h1>
                    <p>Update your personal account information.</p>
                </div>

                <Link
                    to="../profile"
                    className="edit-profile-back-btn"
                >
                    ← Back to Profile
                </Link>
            </div>

            {/* Form Card */}
            <div className="edit-profile-card">

                <div className="edit-profile-card-header">
                    <div className="edit-profile-icon">
                        👤
                    </div>

                    <div>
                        <h2>Personal Information</h2>
                        <p>Update the details associated with your account.</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit}>

                    {/* Messages */}
                    {error && (
                        <div className="edit-profile-alert error">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="edit-profile-alert success">
                            {success}
                        </div>
                    )}

                    <div className="edit-profile-form-grid">

                        {/* First Name */}
                        <div className="edit-profile-form-group">
                            <label htmlFor="first_name">
                                First Name
                            </label>

                            <input
                                type="text"
                                id="first_name"
                                name="first_name"
                                value={formData.first_name}
                                onChange={handleChange}
                                placeholder="Enter first name"
                                required
                            />
                        </div>

                        {/* Last Name */}
                        <div className="edit-profile-form-group">
                            <label htmlFor="last_name">
                                Last Name
                            </label>

                            <input
                                type="text"
                                id="last_name"
                                name="last_name"
                                value={formData.last_name}
                                onChange={handleChange}
                                placeholder="Enter last name"
                                required
                            />
                        </div>

                        {/* Email */}
                        <div className="edit-profile-form-group">
                            <label htmlFor="email">
                                Email Address
                            </label>

                            <input
                                type="email"
                                id="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="Enter email address"
                                required
                            />
                        </div>

                        {/* Phone */}
                        <div className="edit-profile-form-group">
                            <label htmlFor="phone">
                                Phone Number
                            </label>

                            <input
                                type="tel"
                                id="phone"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                placeholder="Enter phone number"
                            />
                        </div>

                        {/* Date of Birth */}
                        <div className="edit-profile-form-group">
                            <label htmlFor="dob">
                                Date of Birth
                            </label>

                            <input
                                type="date"
                                id="dob"
                                name="dob"
                                value={formData.dob}
                                onChange={handleChange}
                            />
                        </div>

                        {/* Username */}
                        <div className="edit-profile-form-group">
                            <label htmlFor="username">
                                Username
                            </label>

                            <input
                                type="text"
                                id="username"
                                value={formData.username}
                                disabled
                            />

                            <small>Username cannot be changed.</small>
                        </div>

                        {/* Role */}
                        <div className="edit-profile-form-group">
                            <label htmlFor="role">
                                Account Role
                            </label>

                            <input
                                type="text"
                                id="role"
                                value={formData.role}
                                disabled
                            />

                            <small>Account role cannot be changed here.</small>
                        </div>

                    </div>

                    {/* Actions */}
                    <div className="edit-profile-actions">

                        <Link
                            to="../profile"
                            className="edit-profile-cancel-btn"
                        >
                            Cancel
                        </Link>

                        <button
                            type="submit"
                            className="edit-profile-save-btn"
                            disabled={saving || !profileLoaded}
                        >
                            {saving ? (
                                <>
                                    <span className="spinner-border spinner-border-sm"></span>
                                    Saving...
                                </>
                            ) : (
                                'Save Changes'
                            )}
                        </button>

                    </div>

                </form>

            </div>

        </div>
    )
}

export default EditProfile
