import api from './api'

// Office details (including media) are shared between the rentals list and
// rental details page. Cache successful responses for the lifetime of the
// session and deduplicate concurrent requests so the same office is never
// fetched twice.
const officeDetailsCache = new Map()
const pendingRequests = new Map()

function getKey(officeId) {
    if (officeId === null || officeId === undefined || officeId === '') {
        return ''
    }

    return String(officeId)
}

export function fetchRentedOfficeDetails(officeId) {
    const key = getKey(officeId)

    if (!key) return Promise.resolve(null)
    if (officeDetailsCache.has(key)) {
        return Promise.resolve(officeDetailsCache.get(key))
    }
    if (pendingRequests.has(key)) {
        return pendingRequests.get(key)
    }

    const request = api.get(`/buildings/offices/rented/${key}/`)
        .then((response) => {
            officeDetailsCache.set(key, response.data)
            return response.data
        })
        .finally(() => {
            pendingRequests.delete(key)
        })

    pendingRequests.set(key, request)

    return request
}

export function clearRentedOfficeDetailsCache() {
    officeDetailsCache.clear()
    pendingRequests.clear()
}
