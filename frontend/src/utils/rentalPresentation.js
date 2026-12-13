function getTodayDate() {
    const dateParts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(new Date())
    const values = Object.fromEntries(
        dateParts.map(part => [part.type, part.value])
    )

    return `${values.year}-${values.month}-${values.day}`
}

function formatRentalDate(date) {
    if (!date) return ''

    const [year, month, day] = date.split('-').map(Number)

    return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    })
}

export function getRentalPresentation(
    rental,
    activeLabel = 'Rented',
    today = getTodayDate()
) {
    const status = rental?.status?.toLowerCase()

    if (status === 'completed') {
        return { label: 'Completed', className: 'completed', phase: 'completed' }
    }

    if (status === 'approved') {
        if (rental.start_date > today) {
            return {
                label: `Reserved · starts ${formatRentalDate(rental.start_date)}`,
                className: 'approved',
                phase: 'reserved'
            }
        }

        if (rental.end_date && today < rental.end_date) {
            return { label: activeLabel, className: 'approved', phase: 'current' }
        }

        return { label: 'Approved', className: 'approved', phase: 'approved' }
    }

    const label = status
        ? status.charAt(0).toUpperCase() + status.slice(1)
        : 'Unknown'

    return { label, className: status || 'unknown', phase: status || 'unknown' }
}

export function isRentalCurrent(rental, today = getTodayDate()) {
    return getRentalPresentation(rental, 'Rented', today).phase === 'current'
}

export function getOfficeRentalPresentation(
    office,
    rentals = [],
    today = getTodayDate()
) {
    const rental = rentals.find(item =>
        String(item.office_space) === String(office.id) &&
        item.status?.toLowerCase() === 'approved'
    )

    if (rental) {
        const presentation = getRentalPresentation(rental, 'Rented', today)

        if (presentation.phase === 'reserved') {
            return { ...presentation, className: office.status }
        }

        if (presentation.phase === 'current') {
            return {
                ...presentation,
                label: 'Rented',
                className: office.status
            }
        }
    }

    const status = office.status?.toLowerCase() || 'unknown'
    const label = status.charAt(0).toUpperCase() + status.slice(1)

    return { label, className: status, phase: status }
}
