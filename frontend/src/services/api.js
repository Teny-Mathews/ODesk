
import axios from 'axios'
import { API_BASE_URL } from './urls'

const api = axios.create({
    baseURL: API_BASE_URL,
})

// Separate Axios instance for refreshing tokens
const refreshApi = axios.create({
    baseURL: API_BASE_URL,
})

const publicAuthEndpoints = [
    '/accounts/login/',
    '/accounts/register/',
    '/accounts/password/forgot/',
    '/accounts/password/reset/',
]

// Request interceptor
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('access_token')
        const requestUrl = config.url || ''
        const skipAuthentication = publicAuthEndpoints.some(
            (endpoint) => requestUrl.includes(endpoint)
        )

        if (token && !skipAuthentication) {
            config.headers.Authorization = `Bearer ${token}`
        }

        config._accessToken = skipAuthentication ? null : token

        return config
    },
    (error) => Promise.reject(error)
)

// Prevent multiple refresh requests at the same time
let refreshPromise = null
let isRedirectingToSignIn = false

function clearTokensAndRedirect() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')

    if (!isRedirectingToSignIn) {
        isRedirectingToSignIn = true
        window.location.href = '/signin'
    }
}

function refreshTokens() {
    if (!refreshPromise) {
        const refreshToken = localStorage.getItem('refresh_token')

        if (!refreshToken) {
            return Promise.reject(new Error('Refresh token is missing.'))
        }

        refreshPromise = refreshApi.post(
            '/accounts/token/refresh/',
            { refresh: refreshToken }
        ).then((response) => {
            const newAccessToken = response.data.access

            localStorage.setItem('access_token', newAccessToken)

            if (response.data.refresh) {
                localStorage.setItem(
                    'refresh_token',
                    response.data.refresh
                )
            }

            return newAccessToken
        }).finally(() => {
            refreshPromise = null
        })
    }

    return refreshPromise
}

export async function logoutFromApi() {
    const refreshToken = localStorage.getItem('refresh_token')

    if (!refreshToken) {
        return
    }

    const accessToken = localStorage.getItem('access_token')

    try {
        await api.post('/accounts/logout/', {
            refresh: refreshToken
        })
    } catch (error) {
        if (error.response?.status !== 401) {
            throw error
        }

        const currentAccessToken = localStorage.getItem('access_token')

        if (!currentAccessToken || currentAccessToken === accessToken) {
            await refreshTokens()
        }

        const currentRefreshToken = localStorage.getItem('refresh_token')

        if (!currentRefreshToken) {
            throw error
        }

        await api.post('/accounts/logout/', {
            refresh: currentRefreshToken
        })
    }
}

// Response interceptor
api.interceptors.response.use(
    (response) => response,

    async (error) => {
        const originalRequest = error.config

        if (!error.response || !originalRequest) {
            return Promise.reject(error)
        }

        const requestUrl = originalRequest.url || ''
        const skipRefresh = [
            ...publicAuthEndpoints,
            '/accounts/token/refresh/',
            '/accounts/logout/',
        ].some((endpoint) => requestUrl.includes(endpoint))

        // Only handle expired/invalid access tokens
        if (
            error.response.status === 401 &&
            !originalRequest._retry &&
            !skipRefresh
        ) {
            originalRequest._retry = true

            const currentAccessToken = localStorage.getItem('access_token')

            // Another request may have refreshed the token before this 401 arrived.
            if (
                currentAccessToken &&
                originalRequest._accessToken &&
                currentAccessToken !== originalRequest._accessToken
            ) {
                originalRequest.headers = originalRequest.headers || {}
                originalRequest.headers.Authorization =
                    `Bearer ${currentAccessToken}`

                return api(originalRequest)
            }

            const refreshToken = localStorage.getItem('refresh_token')

            if (!refreshToken) {
                clearTokensAndRedirect()

                return Promise.reject(error)
            }

            try {
                const newAccessToken = await refreshTokens()

                // Retry the original request
                originalRequest.headers =
                    originalRequest.headers || {}

                originalRequest.headers.Authorization =
                    `Bearer ${newAccessToken}`

                return api(originalRequest)

            } catch (refreshError) {

                clearTokensAndRedirect()

                return Promise.reject(refreshError)

            } finally {
                refreshPromise = null
            }
        }

        return Promise.reject(error)
    }
)

export default api
