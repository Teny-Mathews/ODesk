
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../services/api'
import './Profile.css'

function Profile() {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        async function fetchProfile() {
            try {
                const response = await api.get('/accounts/profile/')
                setUser(response.data)
            } catch (error) {
                console.error('Failed to fetch profile:', error)
                setError('Unable to load profile details.')
            } finally {
                setLoading(false)
            }
        }

        fetchProfile()
    }, [])

    if (loading) {
        return (
            <div className="profile-loading">
                <div className="spinner-border text-primary"></div>
                <p>Loading profile...</p>
            </div>
        )
    }

    if (error) {
        return (
            <div className="profile-error">
                {error}
            </div>
        )
    }

    const fullName =
        `${user?.first_name || ''} ${user?.last_name || ''}`.trim()

    const displayName = fullName || user?.username || 'User'
    const avatarLetter = displayName.charAt(0).toUpperCase()

    return (
        <div className="profile-page">

            {/* Page Header */}
            <div className="profile-page-header">
                <div>
                    <h1>My Profile</h1>
                    <p>Manage your personal account information.</p>
                </div>
            </div>

            {/* Profile Card */}
            <div className="profile-card">

                {/* Profile Banner */}
                <div className="profile-banner"></div>

                {/* Profile Header */}
                <div className="profile-header">

                    <div className="profile-avatar">
                        {avatarLetter}
                    </div>

                    <div className="profile-header-info">
                        <h2>{displayName}</h2>
                        <span className="profile-role">
                            {user?.role || 'User'}
                        </span>
                    </div>

                    <Link
                        to="edit"
                        className="profile-edit-btn"
                    >
                        ✏️ Edit Profile
                    </Link>

                </div>

                {/* Profile Details */}
                <div className="profile-details-section">

                    <h3>Personal Information</h3>

                    <div className="profile-details-grid">

                        <div className="profile-detail-item">
                            <label>First Name</label>
                            <p>{user?.first_name || 'Not provided'}</p>
                        </div>

                        <div className="profile-detail-item">
                            <label>Last Name</label>
                            <p>{user?.last_name || 'Not provided'}</p>
                        </div>

                        <div className="profile-detail-item">
                            <label>Username</label>
                            <p>{user?.username || 'Not provided'}</p>
                        </div>

                        <div className="profile-detail-item">
                            <label>Email Address</label>
                            <p>{user?.email || 'Not provided'}</p>
                        </div>

                        <div className="profile-detail-item">
                            <label>Phone Number</label>
                            <p>{user?.phone || 'Not provided'}</p>
                        </div>

                        <div className="profile-detail-item">
                            <label>Date of Birth</label>
                            <p>{user?.dob || 'Not provided'}</p>
                        </div>

                    </div>

                </div>

                {/* Security Section */}
                <div className="profile-security-section">

                    <div>
                        <h3>Account Security</h3>
                        <p>Keep your account secure by updating your password regularly.</p>
                    </div>

                    <Link
                        to="../change-password"
                        className="profile-password-btn"
                    >
                        🔒 Change Password
                    </Link>

                </div>

            </div>

        </div>
    )
}

export default Profile
