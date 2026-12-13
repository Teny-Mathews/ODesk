import assert from 'node:assert/strict'
import test from 'node:test'

import {
    getOfficeRentalPresentation,
    getRentalPresentation,
    isRentalCurrent
} from './rentalPresentation.js'

test('future approved rental is presented as Reserved with its start date', () => {
    const rental = {
        status: 'approved',
        start_date: '2026-06-16',
        end_date: '2027-06-16'
    }

    const presentation = getRentalPresentation(rental, 'Active', '2026-06-15')

    assert.equal(presentation.phase, 'reserved')
    assert.equal(presentation.label, 'Reserved · starts 16 Jun 2026')
})

test('rental starting today is presented as Active for tenants and Rented for owners', () => {
    const rental = {
        status: 'approved',
        start_date: '2026-06-15',
        end_date: '2027-06-15'
    }

    assert.equal(
        getRentalPresentation(rental, 'Active', '2026-06-15').label,
        'Active'
    )
    assert.equal(
        getRentalPresentation(rental, 'Rented', '2026-06-15').label,
        'Rented'
    )
    assert.equal(isRentalCurrent(rental, '2026-06-15'), true)
})

test('office display distinguishes a future reservation from current occupancy', () => {
    const office = { id: 9, status: 'rented' }
    const futureRental = {
        office_space: 9,
        status: 'approved',
        start_date: '2026-06-16',
        end_date: '2027-06-16'
    }
    const currentRental = {
        ...futureRental,
        start_date: '2026-06-15'
    }

    assert.equal(
        getOfficeRentalPresentation(office, [futureRental], '2026-06-15').label,
        'Reserved · starts 16 Jun 2026'
    )
    assert.equal(
        getOfficeRentalPresentation(office, [currentRental], '2026-06-15').label,
        'Rented'
    )
})
