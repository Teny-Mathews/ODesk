from datetime import date, timedelta
from io import StringIO
from types import SimpleNamespace
from unittest.mock import patch

from django.core.management import call_command, CommandError
from django.db import IntegrityError, transaction
from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from buildings.models import Building, OfficeSpace
from notifications.models import Notification
from rentals.models import Rental
from rentals.date_utils import (
    calculate_rental_end_date,
    rental_period_has_started,
    rental_period_has_ended,
    rental_period_is_current,
)


class RentalDateUtilityTests(TestCase):

    def test_january_31_one_month_uses_february_month_end(self):
        self.assertEqual(
            calculate_rental_end_date(date(2025, 1, 31), 1),
            date(2025, 2, 28)
        )

    def test_january_31_two_months_keeps_march_31(self):
        self.assertEqual(
            calculate_rental_end_date(date(2025, 1, 31), 2),
            date(2025, 3, 31)
        )

    def test_leap_year_february_uses_february_29(self):
        self.assertEqual(
            calculate_rental_end_date(date(2024, 1, 31), 1),
            date(2024, 2, 29)
        )

    def test_normal_february_uses_february_28(self):
        self.assertEqual(
            calculate_rental_end_date(date(2023, 1, 31), 1),
            date(2023, 2, 28)
        )

    def test_rental_starting_today_is_current(self):
        today = date(2026, 6, 15)
        rental = SimpleNamespace(start_date=today, duration_months=1)

        self.assertTrue(rental_period_has_started(rental, today))
        self.assertTrue(rental_period_is_current(rental, today))
        self.assertFalse(rental_period_has_ended(rental, today))

    def test_future_start_rental_has_not_started(self):
        today = date(2026, 6, 15)
        rental = SimpleNamespace(
            start_date=date(2026, 6, 16),
            duration_months=1
        )

        self.assertFalse(rental_period_has_started(rental, today))
        self.assertFalse(rental_period_is_current(rental, today))
        self.assertFalse(rental_period_has_ended(rental, today))

    def test_end_date_boundary_is_exclusive(self):
        today = date(2026, 7, 15)
        rental = SimpleNamespace(
            start_date=date(2026, 6, 15),
            duration_months=1
        )

        self.assertTrue(rental_period_has_started(rental, today))
        self.assertFalse(rental_period_is_current(rental, today))
        self.assertTrue(rental_period_has_ended(rental, today))

    def test_rental_after_end_date_is_not_current(self):
        today = date(2026, 7, 16)
        rental = SimpleNamespace(
            start_date=date(2026, 6, 15),
            duration_months=1
        )

        self.assertTrue(rental_period_has_started(rental, today))
        self.assertFalse(rental_period_is_current(rental, today))
        self.assertTrue(rental_period_has_ended(rental, today))


class RentalIntegrityTests(TestCase):

    def setUp(self):
        self.client = APIClient()
        self.tenant = User.objects.create_user(
            username='tenant-one', email='tenant-one@example.com',
            password='test-password', role='tenant'
        )
        self.other_tenant = User.objects.create_user(
            username='tenant-two', email='tenant-two@example.com',
            password='test-password', role='tenant'
        )
        self.owner = User.objects.create_user(
            username='owner-one', email='owner-one@example.com',
            password='test-password', role='owner'
        )
        self.building = Building.objects.create(
            owner=self.owner,
            building_name='Rental House',
            address='1 Main Street',
            city='Pune',
            district='Pune',
            state='Maharashtra',
            pincode='411001'
        )
        self.office = OfficeSpace.objects.create(
            building=self.building,
            office_number='101',
            area_sqft=500,
            monthly_rent=18000,
            security_deposit=36000
        )
        self.client.force_authenticate(self.tenant)

    def rental_payload(self):
        return {
            'office_space': self.office.id,
            'start_date': (date.today() + timedelta(days=1)).isoformat(),
            'duration_months': 12
        }

    def test_duplicate_active_request_is_rejected_without_extra_notification(self):
        first = self.client.post(
            '/rentals/request/', self.rental_payload(), format='json'
        )
        duplicate = self.client.post(
            '/rentals/request/', self.rental_payload(), format='json'
        )

        self.assertEqual(first.status_code, 201)
        self.assertEqual(duplicate.status_code, 400)
        self.assertEqual(
            Rental.objects.filter(
                tenant=self.tenant,
                office_space=self.office,
                status='pending'
            ).count(),
            1
        )
        self.assertEqual(
            Notification.objects.filter(
                recipient=self.owner,
                notification_type='rental'
            ).count(),
            1
        )

    def test_database_rejects_second_pending_or_approved_rental(self):
        Rental.objects.create(
            tenant=self.tenant,
            office_space=self.office,
            start_date=date.today() + timedelta(days=1),
            duration_months=12,
            monthly_rent=self.office.monthly_rent,
            security_deposit=self.office.security_deposit,
            status='pending'
        )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Rental.objects.create(
                    tenant=self.tenant,
                    office_space=self.office,
                    start_date=date.today() + timedelta(days=2),
                    duration_months=12,
                    monthly_rent=self.office.monthly_rent,
                    security_deposit=self.office.security_deposit,
                    status='approved'
                )

    def test_cancelled_request_does_not_block_a_new_request(self):
        cancelled = Rental.objects.create(
            tenant=self.tenant,
            office_space=self.office,
            start_date=date.today() + timedelta(days=1),
            duration_months=12,
            monthly_rent=self.office.monthly_rent,
            security_deposit=self.office.security_deposit,
            status='cancelled'
        )

        response = self.client.post(
            '/rentals/request/', self.rental_payload(), format='json'
        )

        self.assertEqual(response.status_code, 201)
        self.assertTrue(Rental.objects.filter(id=cancelled.id).exists())

    def test_approval_rejects_competing_pending_request(self):
        first = Rental.objects.create(
            tenant=self.tenant,
            office_space=self.office,
            start_date=date.today() + timedelta(days=1),
            duration_months=12,
            monthly_rent=self.office.monthly_rent,
            security_deposit=self.office.security_deposit,
            status='pending'
        )
        competing = Rental.objects.create(
            tenant=self.other_tenant,
            office_space=self.office,
            start_date=date.today() + timedelta(days=1),
            duration_months=12,
            monthly_rent=self.office.monthly_rent,
            security_deposit=self.office.security_deposit,
            status='pending'
        )
        self.client.force_authenticate(self.owner)

        response = self.client.post(
            f'/rentals/owner-requests/{first.id}/decision/',
            {'action': 'approve'},
            format='json'
        )

        self.assertEqual(response.status_code, 200)
        first.refresh_from_db()
        competing.refresh_from_db()
        self.office.refresh_from_db()
        self.assertEqual(first.status, 'approved')
        self.assertEqual(competing.status, 'rejected')
        self.assertEqual(self.office.status, 'rented')


class RentalExpirationCommandTests(TestCase):

    today = date(2026, 7, 1)

    def setUp(self):
        self.tenant = User.objects.create_user(
            username='expiration-tenant',
            email='expiration-tenant@example.com',
            password='test-password',
            role='tenant'
        )
        self.other_tenant = User.objects.create_user(
            username='expiration-tenant-two',
            email='expiration-tenant-two@example.com',
            password='test-password',
            role='tenant'
        )
        self.owner = User.objects.create_user(
            username='expiration-owner',
            email='expiration-owner@example.com',
            password='test-password',
            role='owner'
        )
        self.building = Building.objects.create(
            owner=self.owner,
            building_name='Expiration House',
            address='1 Main Street',
            city='Pune',
            district='Pune',
            state='Maharashtra',
            pincode='411001'
        )
        self.office = OfficeSpace.objects.create(
            building=self.building,
            office_number='EXP-101',
            area_sqft=500,
            monthly_rent=18000,
            security_deposit=36000,
            status='rented'
        )
        self.other_office = OfficeSpace.objects.create(
            building=self.building,
            office_number='EXP-102',
            area_sqft=500,
            monthly_rent=18000,
            security_deposit=36000,
            status='rented'
        )
        self.client = APIClient()

    def create_rental(
        self,
        tenant=None,
        office=None,
        start_date=date(2026, 6, 1),
        duration_months=1,
        status='approved'
    ):
        return Rental.objects.create(
            tenant=tenant or self.tenant,
            office_space=office or self.office,
            start_date=start_date,
            duration_months=duration_months,
            monthly_rent=18000,
            security_deposit=36000,
            status=status
        )

    def run_expiration_command(self, stdout=None, stderr=None):
        with patch(
            'rentals.management.commands.expire_rentals.timezone.localdate',
            return_value=self.today
        ):
            call_command(
                'expire_rentals',
                stdout=stdout or StringIO(),
                stderr=stderr or StringIO()
            )

    def test_expired_rental_completes_and_notifies_both_parties_once(self):
        rental = self.create_rental()
        output = StringIO()

        self.run_expiration_command(stdout=output)

        rental.refresh_from_db()
        self.office.refresh_from_db()
        self.assertEqual(rental.status, 'completed')
        self.assertEqual(self.office.status, 'available')
        for recipient in [self.tenant, self.owner]:
            self.assertEqual(
                Notification.objects.filter(
                    recipient=recipient,
                    title='Rental Completed'
                ).count(),
                1
            )
        self.assertIn('processed=1 completed=1 skipped=0 errors=0', output.getvalue())

        self.run_expiration_command()

        self.assertEqual(
            Notification.objects.filter(title='Rental Completed').count(),
            2
        )

    def test_non_expired_and_future_rentals_remain_approved(self):
        non_expired = self.create_rental(
            office=self.office,
            start_date=date(2026, 6, 15)
        )
        future = self.create_rental(
            tenant=self.other_tenant,
            office=self.other_office,
            start_date=date(2026, 7, 2)
        )

        self.run_expiration_command()

        non_expired.refresh_from_db()
        future.refresh_from_db()
        self.assertEqual(non_expired.status, 'approved')
        self.assertEqual(future.status, 'approved')
        self.assertFalse(Notification.objects.filter(title='Rental Completed').exists())

    def test_office_remains_rented_for_another_approved_reservation(self):
        expired = self.create_rental()
        future_reservation = self.create_rental(
            tenant=self.other_tenant,
            office=self.office,
            start_date=date(2026, 7, 2)
        )

        self.run_expiration_command()

        expired.refresh_from_db()
        future_reservation.refresh_from_db()
        self.office.refresh_from_db()
        self.assertEqual(expired.status, 'completed')
        self.assertEqual(future_reservation.status, 'approved')
        self.assertEqual(self.office.status, 'rented')

    def test_expiration_preserves_maintenance_office_status(self):
        rental = self.create_rental()
        self.office.status = 'maintenance'
        self.office.save(update_fields=['status'])

        self.run_expiration_command()

        rental.refresh_from_db()
        self.office.refresh_from_db()
        self.assertEqual(rental.status, 'completed')
        self.assertEqual(self.office.status, 'maintenance')

    def test_get_rental_lists_do_not_expire_records_or_create_notifications(self):
        rental = self.create_rental()
        self.client.force_authenticate(self.tenant)

        tenant_response = self.client.get('/rentals/myrentals/')
        self.client.force_authenticate(self.owner)
        owner_response = self.client.get('/rentals/owner-requests/')

        self.assertEqual(tenant_response.status_code, 200)
        self.assertEqual(owner_response.status_code, 200)
        rental.refresh_from_db()
        self.office.refresh_from_db()
        self.assertEqual(rental.status, 'approved')
        self.assertEqual(self.office.status, 'rented')
        self.assertFalse(Notification.objects.filter(title='Rental Completed').exists())

    def test_command_reports_individual_failure_and_continues(self):
        failed_rental = self.create_rental(office=self.office)
        completed_rental = self.create_rental(
            tenant=self.other_tenant,
            office=self.other_office
        )
        output = StringIO()
        errors = StringIO()

        def fail_one_tenant_notification(**kwargs):
            if kwargs['recipient'] == self.tenant:
                raise RuntimeError('test notification failure')
            return None

        with patch(
            'rentals.management.commands.expire_rentals.create_notification',
            side_effect=fail_one_tenant_notification
        ):
            with self.assertRaises(CommandError):
                self.run_expiration_command(stdout=output, stderr=errors)

        failed_rental.refresh_from_db()
        completed_rental.refresh_from_db()
        self.assertEqual(failed_rental.status, 'approved')
        self.assertEqual(completed_rental.status, 'completed')
        self.assertIn('Failed to process rental', errors.getvalue())
        self.assertIn('processed=2 completed=1 skipped=0 errors=1', output.getvalue())
