from datetime import date, timedelta

from django.db import IntegrityError, transaction
from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from buildings.models import Building, OfficeSpace
from notifications.models import Notification
from payments.models import Payment
from rentals.models import Rental


class PaymentIntegrityTests(TestCase):

    def setUp(self):
        self.client = APIClient()
        self.owner = User.objects.create_user(
            username='owner-one', email='owner-one@example.com',
            password='test-password', role='owner'
        )
        self.tenant = User.objects.create_user(
            username='tenant-one', email='tenant-one@example.com',
            password='test-password', role='tenant'
        )
        building = Building.objects.create(
            owner=self.owner,
            building_name='Payment House',
            address='1 Main Street',
            city='Pune',
            district='Pune',
            state='Maharashtra',
            pincode='411001'
        )
        office = OfficeSpace.objects.create(
            building=building,
            office_number='101',
            area_sqft=500,
            monthly_rent=18000,
            security_deposit=36000
        )
        self.rental = Rental.objects.create(
            tenant=self.tenant,
            office_space=office,
            start_date=date.today(),
            duration_months=12,
            monthly_rent=18000,
            security_deposit=36000,
            status='approved'
        )
        self.client.force_authenticate(self.owner)

    def create_payment(self, payment_type, due_date, amount):
        return self.client.post(
            f'/payments/create/{self.rental.id}/',
            {
                'payment_type': payment_type,
                'due_date': due_date.isoformat(),
                'amount': amount
            },
            format='json'
        )

    def test_duplicate_deposit_is_rejected_without_extra_notification(self):
        due_date = date.today() + timedelta(days=1)

        first = self.create_payment('security_deposit', due_date, 36000)
        duplicate = self.create_payment('security_deposit', due_date, 36000)

        self.assertEqual(first.status_code, 201)
        self.assertEqual(duplicate.status_code, 400)
        self.assertEqual(
            Payment.objects.filter(
                rental=self.rental,
                payment_type='security_deposit'
            ).count(),
            1
        )
        self.assertEqual(
            Notification.objects.filter(
                recipient=self.tenant,
                notification_type='payment'
            ).count(),
            1
        )

    def test_rent_duplicates_are_scoped_to_rental_and_due_date(self):
        first_due_date = date.today() + timedelta(days=1)
        next_due_date = first_due_date + timedelta(days=30)

        first = self.create_payment('rent', first_due_date, 18000)
        duplicate = self.create_payment('rent', first_due_date, 18000)
        next_month = self.create_payment('rent', next_due_date, 18000)

        self.assertEqual(first.status_code, 201)
        self.assertEqual(duplicate.status_code, 400)
        self.assertEqual(next_month.status_code, 201)
        self.assertEqual(
            Payment.objects.filter(
                rental=self.rental,
                payment_type='rent'
            ).count(),
            2
        )

    def test_database_constraints_reject_duplicate_deposit_and_rent(self):
        due_date = date.today() + timedelta(days=1)
        Payment.objects.create(
            rental=self.rental,
            payment_type='security_deposit',
            amount=36000,
            due_date=due_date
        )
        Payment.objects.create(
            rental=self.rental,
            payment_type='rent',
            amount=18000,
            due_date=due_date
        )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Payment.objects.create(
                    rental=self.rental,
                    payment_type='security_deposit',
                    amount=36000,
                    due_date=due_date + timedelta(days=30)
                )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Payment.objects.create(
                    rental=self.rental,
                    payment_type='rent',
                    amount=18000,
                    due_date=due_date
                )

    def test_paid_payment_cannot_be_updated(self):
        payment = Payment.objects.create(
            rental=self.rental,
            payment_type='rent',
            amount=18000,
            due_date=date.today() - timedelta(days=1),
            paid_date=date.today(),
            payment_method='cash',
            status='paid'
        )

        response = self.client.patch(
            f'/payments/update/{payment.id}/',
            {'amount': 100},
            format='json'
        )

        self.assertEqual(response.status_code, 400)
        payment.refresh_from_db()
        self.assertEqual(payment.amount, 18000)
