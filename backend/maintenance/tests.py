from datetime import date
from unittest.mock import patch

from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from buildings.models import Building, OfficeSpace
from maintenance.models import MaintenanceRequest
from rentals.models import Rental


class MaintenanceAccessTests(TestCase):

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
            building_name='Maintenance House',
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
        self.office = OfficeSpace.objects.create(
            building=self.building,
            office_number='101',
            area_sqft=500,
            monthly_rent=1000,
            security_deposit=1000
        )
        self.other_office = OfficeSpace.objects.create(
            building=self.other_building,
            office_number='201',
            area_sqft=500,
            monthly_rent=1000,
            security_deposit=1000
        )
        self.request = MaintenanceRequest.objects.create(
            tenant=self.tenant,
            office_space=self.office,
            title='Leaking tap',
            description='The sink is leaking.',
            category='plumbing',
            priority='high'
        )
        self.rental = Rental.objects.create(
            tenant=self.tenant,
            office_space=self.office,
            start_date=date.today(),
            duration_months=12,
            monthly_rent=1000,
            security_deposit=1000,
            status='approved'
        )

    def test_lists_and_detail_are_scoped_by_role(self):
        self.client.force_authenticate(self.tenant)
        tenant_list = self.client.get('/maintenance/my-requests/')
        tenant_detail = self.client.get(f'/maintenance/detail/{self.request.id}/')
        self.assertEqual([item['id'] for item in tenant_list.data], [self.request.id])
        self.assertEqual(tenant_detail.status_code, 200)

        self.client.force_authenticate(self.other_tenant)
        self.assertEqual(
            self.client.get(f'/maintenance/detail/{self.request.id}/').status_code,
            404
        )

        self.client.force_authenticate(self.owner)
        owner_list = self.client.get('/maintenance/owner-requests/')
        self.assertEqual([item['id'] for item in owner_list.data], [self.request.id])
        self.assertEqual(
            self.client.get(f'/maintenance/detail/{self.request.id}/').status_code,
            200
        )

        self.client.force_authenticate(self.other_owner)
        self.assertEqual(
            self.client.get(f'/maintenance/detail/{self.request.id}/').status_code,
            404
        )

    def test_responses_include_nested_details_and_preserve_ids(self):
        self.client.force_authenticate(self.owner)

        response = self.client.get(f'/maintenance/detail/{self.request.id}/')

        self.assertEqual(response.data['tenant'], self.tenant.id)
        self.assertEqual(response.data['office_space'], self.office.id)
        self.assertEqual(response.data['tenant_details']['username'], 'tenant-one')
        self.assertEqual(
            response.data['office_space_details']['office_number'], '101'
        )
        self.assertEqual(
            response.data['office_space_details']['building']['building_name'],
            'Maintenance House'
        )

    def test_tenant_can_create_only_for_approved_rental(self):
        today = date(2026, 6, 15)
        self.rental.start_date = today
        self.rental.save(update_fields=['start_date'])
        self.client.force_authenticate(self.tenant)

        with patch('maintenance.views.timezone.localdate', return_value=today):
            response = self.client.post(
                '/maintenance/create/',
                {
                    'office_space': self.office.id,
                    'title': 'Broken light',
                    'description': 'Light does not turn on.',
                    'category': 'electrical',
                    'priority': 'medium'
                },
                format='multipart'
            )
            denied_response = self.client.post(
                '/maintenance/create/',
                {
                    'office_space': self.other_office.id,
                    'title': 'Broken light',
                    'description': 'Light does not turn on.',
                    'category': 'electrical',
                    'priority': 'medium'
                },
                format='multipart'
            )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(denied_response.status_code, 400)

    def test_tenant_cannot_create_request_before_rental_start(self):
        today = date(2026, 6, 15)
        self.rental.start_date = date(2026, 6, 16)
        self.rental.save(update_fields=['start_date'])
        self.client.force_authenticate(self.tenant)

        with patch('maintenance.views.timezone.localdate', return_value=today):
            response = self.client.post(
                '/maintenance/create/',
                {
                    'office_space': self.office.id,
                    'title': 'Broken light',
                    'description': 'Light does not turn on.',
                    'category': 'electrical',
                    'priority': 'medium'
                },
                format='multipart'
            )

        self.assertEqual(response.status_code, 400)

    def test_tenant_cannot_create_request_on_or_after_rental_end(self):
        today = date(2026, 7, 15)
        self.rental.start_date = date(2026, 6, 15)
        self.rental.duration_months = 1
        self.rental.save(update_fields=['start_date', 'duration_months'])
        self.client.force_authenticate(self.tenant)
        payload = {
            'office_space': self.office.id,
            'title': 'Broken light',
            'description': 'Light does not turn on.',
            'category': 'electrical',
            'priority': 'medium'
        }

        with patch('maintenance.views.timezone.localdate', return_value=today):
            on_boundary = self.client.post(
                '/maintenance/create/', payload, format='multipart'
            )

        self.assertEqual(on_boundary.status_code, 400)

        today = date(2026, 7, 16)
        with patch('maintenance.views.timezone.localdate', return_value=today):
            after_end = self.client.post(
                '/maintenance/create/', payload, format='multipart'
            )

        self.assertEqual(after_end.status_code, 400)

    def test_owner_transitions_match_backend_rules_and_are_property_scoped(self):
        self.client.force_authenticate(self.owner)

        invalid_transition = self.client.patch(
            f'/maintenance/update/{self.request.id}/',
            {'status': 'completed'}, format='json'
        )
        in_progress = self.client.patch(
            f'/maintenance/update/{self.request.id}/',
            {'status': 'in_progress'}, format='json'
        )
        completed = self.client.patch(
            f'/maintenance/update/{self.request.id}/',
            {'status': 'completed'}, format='json'
        )

        self.assertEqual(invalid_transition.status_code, 400)
        self.assertEqual(in_progress.status_code, 200)
        self.assertEqual(completed.status_code, 200)

        self.client.force_authenticate(self.other_owner)
        denied_update = self.client.patch(
            f'/maintenance/update/{self.request.id}/',
            {'status': 'rejected'}, format='json'
        )
        self.assertEqual(denied_update.status_code, 404)

    def test_tenant_cancel_is_limited_to_own_pending_requests(self):
        self.client.force_authenticate(self.other_tenant)

        denied_response = self.client.patch(
            f'/maintenance/cancel/{self.request.id}/', {}, format='json'
        )

        self.assertEqual(denied_response.status_code, 404)
        self.assertEqual(self.request.status, 'pending')
