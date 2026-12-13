from django.db import IntegrityError, transaction
from django.test import TestCase
from datetime import date, timedelta
from unittest.mock import patch
from rest_framework.test import APIClient

from accounts.models import User
from buildings.models import Building, OfficeSpace
from notifications.models import Notification
from rentals.models import Rental
from .models import Review


class ReviewAccessTests(TestCase):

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
        self.other_owner = User.objects.create_user(
            username='owner-two', email='owner-two@example.com',
            password='test-password', role='owner'
        )
        self.building = Building.objects.create(
            owner=self.owner,
            building_name='Review House',
            address='1 Main Street',
            city='Pune',
            district='Pune',
            state='Maharashtra',
            pincode='411001'
        )
        self.other_building = Building.objects.create(
            owner=self.other_owner,
            building_name='Other House',
            address='2 Main Street',
            city='Pune',
            district='Pune',
            state='Maharashtra',
            pincode='411002'
        )
        self.tenant_review = Review.objects.create(
            reviewer=self.tenant,
            building=self.building,
            rating=5,
            comment='Great'
        )
        self.other_review = Review.objects.create(
            reviewer=self.other_tenant,
            building=self.other_building,
            rating=3,
            comment='Fine'
        )

    def test_tenant_list_contains_only_own_reviews(self):
        self.client.force_authenticate(self.tenant)

        response = self.client.get('/reviews/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual([item['id'] for item in response.data], [self.tenant_review.id])

    def test_owner_list_and_detail_are_limited_to_owned_properties(self):
        self.client.force_authenticate(self.owner)

        list_response = self.client.get('/reviews/')
        detail_response = self.client.get(f'/reviews/{self.tenant_review.id}/')
        forbidden_response = self.client.get(f'/reviews/{self.other_review.id}/')

        self.assertEqual([item['id'] for item in list_response.data], [self.tenant_review.id])
        self.assertEqual(detail_response.status_code, 200)
        self.assertEqual(forbidden_response.status_code, 404)

    def test_tenant_detail_and_mutations_are_limited_to_own_reviews(self):
        self.client.force_authenticate(self.tenant)

        self.assertEqual(
            self.client.get(f'/reviews/{self.tenant_review.id}/').status_code,
            200
        )
        self.assertEqual(
            self.client.get(f'/reviews/{self.other_review.id}/').status_code,
            404
        )
        self.assertEqual(
            self.client.patch(
                f'/reviews/update/{self.other_review.id}/',
                {'rating': 1}, format='json'
            ).status_code,
            404
        )
        self.assertEqual(
            self.client.delete(f'/reviews/delete/{self.other_review.id}/').status_code,
            404
        )
        self.assertTrue(Review.objects.filter(id=self.other_review.id).exists())

    def test_owner_cannot_update_or_delete_reviews(self):
        self.client.force_authenticate(self.owner)

        update_response = self.client.patch(
            f'/reviews/update/{self.tenant_review.id}/',
            {'rating': 1}, format='json'
        )
        delete_response = self.client.delete(
            f'/reviews/delete/{self.tenant_review.id}/'
        )

        self.assertEqual(update_response.status_code, 403)
        self.assertEqual(delete_response.status_code, 403)
        self.assertTrue(Review.objects.filter(id=self.tenant_review.id).exists())

    def test_review_creation_keeps_single_owner_notification(self):
        self.client.force_authenticate(self.tenant)

        office = OfficeSpace.objects.create(
            building=self.building,
            office_number='101',
            area_sqft=500,
            monthly_rent=1000,
            security_deposit=1000
        )
        Rental.objects.create(
            tenant=self.tenant,
            office_space=office,
            start_date=date.today(),
            duration_months=12,
            monthly_rent=1000,
            security_deposit=1000,
            status='approved'
        )

        response = self.client.post(
            '/reviews/create/',
            {'office_space': office.id, 'rating': 4, 'comment': 'Updated'},
            format='json'
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            Notification.objects.filter(
                recipient=self.owner,
                notification_type='review'
            ).count(),
            1
        )

    def create_eligible_office_rental(self, start_date, status='approved'):
        office = OfficeSpace.objects.create(
            building=self.building,
            office_number=f'R-{Rental.objects.count() + 1}',
            area_sqft=500,
            monthly_rent=1000,
            security_deposit=1000
        )
        rental = Rental.objects.create(
            tenant=self.tenant,
            office_space=office,
            start_date=start_date,
            duration_months=1,
            monthly_rent=1000,
            security_deposit=1000,
            status=status
        )
        return office, rental

    def submit_office_review(self, office):
        return self.client.post(
            '/reviews/create/',
            {'office_space': office.id, 'rating': 4, 'comment': 'Good'},
            format='json'
        )

    def test_review_is_denied_before_rental_start(self):
        today = date(2026, 6, 15)
        office, _ = self.create_eligible_office_rental(
            today + timedelta(days=1)
        )
        self.client.force_authenticate(self.tenant)

        with patch('reviews.views.timezone.localdate', return_value=today):
            response = self.submit_office_review(office)

        self.assertEqual(response.status_code, 403)
        self.assertFalse(
            Notification.objects.filter(
                recipient=self.owner,
                notification_type='review'
            ).exists()
        )

    def test_review_is_allowed_during_current_rental(self):
        today = date(2026, 6, 15)
        office, _ = self.create_eligible_office_rental(
            today - timedelta(days=1)
        )
        self.client.force_authenticate(self.tenant)

        with patch('reviews.views.timezone.localdate', return_value=today):
            response = self.submit_office_review(office)

        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            Notification.objects.filter(
                recipient=self.owner,
                notification_type='review'
            ).count(),
            1
        )

    def test_review_is_allowed_after_rental_completion(self):
        today = date(2026, 6, 15)
        office, _ = self.create_eligible_office_rental(
            today - timedelta(days=60),
            status='completed'
        )
        self.client.force_authenticate(self.tenant)

        with patch('reviews.views.timezone.localdate', return_value=today):
            response = self.submit_office_review(office)

        self.assertEqual(response.status_code, 201)

    def test_review_update_is_denied_for_future_rental_target(self):
        today = date(2026, 6, 15)
        office, _ = self.create_eligible_office_rental(
            today + timedelta(days=1)
        )
        self.client.force_authenticate(self.tenant)

        with patch('reviews.views.timezone.localdate', return_value=today):
            response = self.client.patch(
                f'/reviews/update/{self.tenant_review.id}/',
                {'building': None, 'office_space': office.id},
                format='json'
            )

        self.assertEqual(response.status_code, 403)
        self.tenant_review.refresh_from_db()
        self.assertEqual(self.tenant_review.building, self.building)
        self.assertIsNone(self.tenant_review.office_space)

    def test_duplicate_review_is_rejected_without_notification(self):
        self.client.force_authenticate(self.tenant)
        office = OfficeSpace.objects.create(
            building=self.building,
            office_number='102',
            area_sqft=500,
            monthly_rent=1000,
            security_deposit=1000
        )
        Rental.objects.create(
            tenant=self.tenant,
            office_space=office,
            start_date=date.today(),
            duration_months=12,
            monthly_rent=1000,
            security_deposit=1000,
            status='approved'
        )

        response = self.client.post(
            '/reviews/create/',
            {'building': self.building.id, 'rating': 4, 'comment': 'Again'},
            format='json'
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            Review.objects.filter(
                reviewer=self.tenant,
                building=self.building
            ).count(),
            1
        )
        self.assertFalse(
            Notification.objects.filter(
                recipient=self.owner,
                notification_type='review'
            ).exists()
        )

    def test_database_constraint_rejects_duplicate_building_and_office_reviews(self):
        office = OfficeSpace.objects.create(
            building=self.building,
            office_number='103',
            area_sqft=500,
            monthly_rent=1000,
            security_deposit=1000
        )

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Review.objects.create(
                    reviewer=self.tenant,
                    building=self.building,
                    rating=4,
                    comment='Duplicate building review'
                )

        Review.objects.create(
            reviewer=self.tenant,
            office_space=office,
            rating=4,
            comment='Office review'
        )
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Review.objects.create(
                    reviewer=self.tenant,
                    office_space=office,
                    rating=3,
                    comment='Duplicate office review'
                )
