import calendar

from datetime import date

from django.utils import timezone


def calculate_rental_end_date(start_date, duration_months):

    month = start_date.month - 1 + duration_months
    year = start_date.year + month // 12
    month = month % 12 + 1
    day = min(
        start_date.day,
        calendar.monthrange(year, month)[1]
    )

    return date(year, month, day)


def rental_period_has_started(rental, today=None):

    today = today or timezone.localdate()

    return rental.start_date <= today


def rental_period_is_current(rental, today=None):

    today = today or timezone.localdate()
    end_date = calculate_rental_end_date(
        rental.start_date,
        rental.duration_months
    )

    return rental.start_date <= today < end_date


def rental_period_has_ended(rental, today=None):

    today = today or timezone.localdate()
    end_date = calculate_rental_end_date(
        rental.start_date,
        rental.duration_months
    )

    return today >= end_date
