from django.contrib.auth.tokens import default_token_generator
from django.core.cache import cache
from django.db import IntegrityError, transaction
from django.test import TestCase
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.test import APIClient
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import User
from accounts.serializers import RegisterSerializer


class AccountSecurityTests(TestCase):

    def setUp(self):
        self.client = APIClient()
        cache.clear()
        self.password = 'Unique-Secure-Password-2026!'
        self.user = User.objects.create_user(
            username='account-user',
            email='account@example.com',
            password=self.password,
            role='tenant'
        )

    def test_registration_normalizes_email_and_rejects_case_variants(self):
        serializer = RegisterSerializer(data={
            'first_name': 'Email',
            'last_name': 'Test',
            'email': '  New.User@Example.com  ',
            'password': 'Distinct-Registration-Password-2026!',
            'confirm_password': 'Distinct-Registration-Password-2026!',
            'role': 'tenant'
        })

        self.assertTrue(serializer.is_valid(), serializer.errors)
        created_user = serializer.save()
        self.assertEqual(created_user.email, 'new.user@example.com')

        duplicate = RegisterSerializer(data={
            'first_name': 'Duplicate',
            'last_name': 'Email',
            'email': 'NEW.USER@EXAMPLE.COM',
            'password': 'Another-Registration-Password-2026!',
            'confirm_password': 'Another-Registration-Password-2026!',
            'role': 'tenant'
        })

        self.assertFalse(duplicate.is_valid())
        self.assertIn('email', duplicate.errors)

    def test_database_rejects_case_insensitive_duplicate_email(self):
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                User.objects.create_user(
                    username='account-user-case-variant',
                    email='ACCOUNT@EXAMPLE.COM',
                    password=self.password
                )

    def test_login_accepts_case_insensitive_email(self):
        response = self.client.post(
            '/accounts/login/',
            {'username': 'ACCOUNT@EXAMPLE.COM', 'password': self.password},
            format='json'
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)

    def test_login_is_throttled_after_configured_ip_limit(self):
        for _ in range(10):
            response = self.client.post(
                '/accounts/login/',
                {'username': 'unknown@example.com', 'password': 'incorrect'},
                format='json'
            )
            self.assertEqual(response.status_code, 401)

        throttled_response = self.client.post(
            '/accounts/login/',
            {'username': 'unknown@example.com', 'password': 'incorrect'},
            format='json'
        )

        self.assertEqual(throttled_response.status_code, 429)

    def test_password_change_blacklists_refresh_but_current_access_remains_valid(self):
        refresh = RefreshToken.for_user(self.user)
        access = str(refresh.access_token)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')

        response = self.client.post(
            '/accounts/change-password/',
            {
                'old_password': self.password,
                'new_password': 'Changed-Secure-Password-2026!'
            },
            format='json'
        )

        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('Changed-Secure-Password-2026!'))
        self.assertTrue(
            BlacklistedToken.objects.filter(token__jti=refresh['jti']).exists()
        )

        # Access tokens are stateless and remain valid until their expiry.
        self.assertEqual(self.client.get('/accounts/profile/').status_code, 200)
        refresh_response = self.client.post(
            '/accounts/token/refresh/',
            {'refresh': str(refresh)},
            format='json'
        )
        self.assertEqual(refresh_response.status_code, 401)

    def test_password_reset_still_blacklists_outstanding_refresh_tokens(self):
        refresh = RefreshToken.for_user(self.user)
        uid = urlsafe_base64_encode(force_bytes(self.user.pk))
        token = default_token_generator.make_token(self.user)

        response = self.client.post(
            '/accounts/password/reset/',
            {
                'uid': uid,
                'token': token,
                'new_password': 'Reset-Secure-Password-2026!'
            },
            format='json'
        )

        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('Reset-Secure-Password-2026!'))
        with self.assertRaises(TokenError):
            RefreshToken(str(refresh))
