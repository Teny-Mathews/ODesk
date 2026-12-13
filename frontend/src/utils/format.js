// Shared presentation helpers for the notifications, reviews and payments views.

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function parseDateValue(value) {
    if (!value) return null

    if (typeof value === 'string' && DATE_ONLY_PATTERN.test(value)) {
        const [year, month, day] = value.split('-').map(Number)
        return new Date(year, month - 1, day)
    }

    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? null : date
}

export function formatCurrency(value, maximumFractionDigits = 0) {
    if (value === null || value === undefined || value === '') return '—'

    const amount = Number(value)

    if (!Number.isFinite(amount)) return '—'

    return amount.toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits,
    })
}

export function formatDate(value) {
    const date = parseDateValue(value)

    if (!date) return '—'

    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
}

export function formatDateTime(value) {
    const date = parseDateValue(value)

    if (!date) return '—'

    return date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    })
}

export function titleCase(value, fallback = '—') {
    if (!value) return fallback

    return String(value)
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (character) => character.toUpperCase())
}

export function paymentTypeLabel(type) {
    if (type === 'rent') return 'Monthly Rent'
    if (type === 'security_deposit') return 'Security Deposit'

    return titleCase(type, 'Payment')
}

export function paymentMethodLabel(method) {
    if (!method) return '—'

    const labels = {
        upi: 'UPI',
        cash: 'Cash',
        bank_transfer: 'Bank Transfer',
        card: 'Card',
    }

    return labels[method] || titleCase(method)
}

export function paymentStatusLabel(status) {
    if (!status) return 'Unknown'

    const value = String(status).toLowerCase()
    const labels = {
        paid: 'Paid',
        pending: 'Pending',
        overdue: 'Overdue',
    }

    return labels[value] || titleCase(value)
}

export function paymentStatusTone(status) {
    const value = String(status || '').toLowerCase()

    if (value === 'paid') return 'paid'
    if (value === 'overdue') return 'overdue'
    if (value === 'pending') return 'pending'

    return 'neutral'
}

export function getRentalProperty(rentalDetails) {
    const rental = rentalDetails || {}
    const office = rental.office_space_details || {}
    const building = office.building || {}
    const tenant = rental.tenant_details || {}

    const tenantName =
        `${tenant.first_name || ''} ${tenant.last_name || ''}`.trim() ||
        tenant.username ||
        (tenant.id ? `Tenant #${tenant.id}` : '')

    const officeLabel = office.office_number
        ? `Office ${office.office_number}`
        : office.id
            ? `Office #${office.id}`
            : 'Office not available'

    return {
        rental,
        office,
        building,
        tenant,
        rentalId: rental.id || '',
        officeNumber: office.office_number || '',
        officeLabel,
        buildingName: building.building_name || '',
        tenantName: tenantName || 'Tenant not available',
        location: [building.address, building.city, building.district, building.state]
            .filter(Boolean)
            .join(', '),
    }
}

export function getTodayDate() {
    const dateParts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(new Date())

    const values = Object.fromEntries(
        dateParts.map((part) => [part.type, part.value])
    )

    return `${values.year}-${values.month}-${values.day}`
}
