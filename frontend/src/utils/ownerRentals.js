import { getRentalPresentation } from './rentalPresentation'

export const OWNER_RENTAL_SECTIONS = [
    { id: 'requests', label: 'Requests' },
    { id: 'active', label: 'Active Rentals' },
    { id: 'history', label: 'History' },
]

export function getRentalList(data) {
    if (Array.isArray(data)) return data
    if (Array.isArray(data?.results)) return data.results
    return []
}

export function getRentalSection(rental) {
    const status = String(rental?.status || '').toLowerCase()

    if (status === 'pending') return 'requests'
    if (status === 'approved') return 'active'

    // Completed, rejected, cancelled and any unexpected status stay visible.
    return 'history'
}

export function getOwnerRentalStatus(rental) {
    const presentation = getRentalPresentation(rental)

    if (presentation.phase === 'reserved') {
        return { ...presentation, label: 'Reserved' }
    }

    if (presentation.phase === 'current') {
        return { ...presentation, label: 'Active' }
    }

    return presentation
}

export function getTenantName(tenant) {
    const fullName = `${tenant?.first_name || ''} ${tenant?.last_name || ''}`.trim()
    return fullName || tenant?.username || ''
}

export function getTenantInitial(tenant) {
    const name = getTenantName(tenant) || tenant?.email || 'T'
    return name.charAt(0).toUpperCase()
}

export function getTenantContact(tenant) {
    if (tenant?.email) return tenant.email
    if (tenant?.username) return `@${tenant.username}`
    return 'Contact not provided'
}

export function getOfficeLabel(office, rental) {
    if (office?.office_number) return `Office ${office.office_number}`
    if (office?.id) return `Office #${office.id}`
    if (rental?.office_space) return `Office #${rental.office_space}`
    return 'Office details unavailable'
}

export function getBuildingLocation(building) {
    return [
        building?.address,
        building?.city,
        building?.district,
        building?.state,
        building?.pincode,
    ].filter(Boolean).join(', ')
}

export function formatCurrency(value) {
    if (value === null || value === undefined || value === '') return 'Not provided'

    const amount = Number(value)
    if (!Number.isFinite(amount)) return 'Not provided'

    return `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
}

function parseDateValue(value) {
    if (!value) return null

    const text = String(value)
    const date = /^\d{4}-\d{2}-\d{2}$/.test(text)
        ? new Date(`${text}T00:00:00`)
        : new Date(text)

    return Number.isNaN(date.getTime()) ? null : date
}

export function formatDate(value) {
    const date = parseDateValue(value)
    if (!date) return 'Not provided'

    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

export function formatDateTime(value) {
    const date = parseDateValue(value)
    if (!date) return 'Not provided'

    return date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Kolkata',
    })
}

export function getDurationLabel(value) {
    const duration = Number(value)
    if (!Number.isFinite(duration) || duration <= 0) return 'Not provided'
    return `${duration} ${duration === 1 ? 'month' : 'months'}`
}

export function getPaymentRentalId(payment) {
    if (payment?.rental && typeof payment.rental === 'object') {
        return payment.rental.id
    }

    return payment?.rental
}

export function getSectionCounts(rentals) {
    return rentals.reduce((counts, rental) => {
        const section = getRentalSection(rental)
        counts[section] += 1
        return counts
    }, { requests: 0, active: 0, history: 0 })
}

export function getApprovedTotals(rentals) {
    return rentals.reduce((totals, rental) => {
        if (String(rental?.status || '').toLowerCase() !== 'approved') {
            return totals
        }

        totals.monthlyRent += Number(rental.monthly_rent) || 0
        totals.securityDeposit += Number(rental.security_deposit) || 0
        return totals
    }, { monthlyRent: 0, securityDeposit: 0 })
}
