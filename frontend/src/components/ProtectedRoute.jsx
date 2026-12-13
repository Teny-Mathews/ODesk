import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import api from '../services/api'

let profileRequest = null
let profileRequestToken = null

function fetchProfile(token) {
    if (profileRequest && profileRequestToken === token) {
        return profileRequest
    }

    profileRequestToken = token
    profileRequest = api.get('/accounts/profile/')
        .then((response) => response.data)
        .finally(() => {
            if (profileRequestToken === token) {
                profileRequest = null
                profileRequestToken = null
            }
        })

    return profileRequest
}

function ProtectedRoute({ requiredRole }) {
    const token = localStorage.getItem('access_token')
    const refreshToken = localStorage.getItem('refresh_token')
    const hasAuthTokens = Boolean(token || refreshToken)
    const [profile, setProfile] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [retryCount, setRetryCount] = useState(0)
    const [unauthorized, setUnauthorized] = useState(false)

    useEffect(() => {
        if (!hasAuthTokens) {
            return
        }

        let isMounted = true

        fetchProfile(token)
            .then((userProfile) => {
                if (isMounted) {
                    setProfile(userProfile)
                    setError('')
                    setLoading(false)
                }
            })
            .catch((requestError) => {
                if (!isMounted) {
                    return
                }

                if (
                    requestError.response?.status === 401 ||
                    requestError.response?.status === 403
                ) {
                    localStorage.removeItem('access_token')
                    localStorage.removeItem('refresh_token')
                    setUnauthorized(true)
                    return
                }

                setError('Unable to verify your account. Please try again.')
                setLoading(false)
            })

        return () => {
            isMounted = false
        }
    }, [hasAuthTokens, token, retryCount])

    if (!hasAuthTokens || unauthorized) {
        return <Navigate to="/signin" replace />
    }

    if (loading) {
        return (
            <div
                className="protected-route-loading"
                role="status"
                aria-live="polite"
                style={{
                    display: 'flex',
                    justifyContent: 'center',
                    padding: '2rem',
                }}
            >
                Verifying your account...
            </div>
        )
    }

    if (error) {
        return (
            <div
                className="protected-route-error"
                role="alert"
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '2rem',
                }}
            >
                <p>{error}</p>
                <button
                    type="button"
                    onClick={() => {
                        setLoading(true)
                        setError('')
                        setRetryCount((count) => count + 1)
                    }}
                >
                    Retry
                </button>
            </div>
        )
    }

    if (!profile) {
        return <Navigate to="/signin" replace />
    }

    if (profile.role !== requiredRole) {
        const dashboard = profile.role === 'owner'
            ? '/owner/dashboard'
            : profile.role === 'tenant'
                ? '/tenant/dashboard'
                : '/signin'

        return <Navigate to={dashboard} replace />
    }

    return <Outlet context={profile} />
}

export default ProtectedRoute
