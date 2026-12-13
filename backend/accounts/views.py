import logging
from urllib.parse import urlencode
from django.contrib.auth.tokens import default_token_generator
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
    OutstandingToken,
)
from .serializers import (
    ForgotPasswordSerializer,
    RegisterSerializer,
    ResetPasswordSerializer,
    UserProfileSerializer,
)
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth.password_validation import validate_password
from django.db.models.deletion import ProtectedError
from .services import send_password_reset_email, send_welcome_email
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import EmailTokenObtainPairSerializer
from rest_framework.permissions import IsAuthenticated, AllowAny
from .throttles import IPScopedRateThrottle

logger = logging.getLogger(__name__)


class RegisterView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [IPScopedRateThrottle]
    throttle_scope = 'register'

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)

        if serializer.is_valid():
            user = serializer.save()

            try:
                send_welcome_email(user)
            except Exception:
                pass

            return Response(
                {'message': 'User registered successfully',
                'user': serializer.data},status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    


class LogoutView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get('refresh')

        if not refresh_token:
            return Response(
                {'error': 'Refresh token is required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            token = RefreshToken(refresh_token)

            user_id_claim = settings.SIMPLE_JWT.get(
                'USER_ID_CLAIM',
                'user_id'
            )

            if str(token.get(user_id_claim)) != str(request.user.pk):
                return Response(
                    {'error': 'Invalid or expired refresh token'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            token.blacklist()

            return Response(
                {'message': 'Logout successful'},
                status=status.HTTP_200_OK
            )

        except Exception:
            return Response(
                {'error': 'Invalid or expired refresh token'},
                status=status.HTTP_400_BAD_REQUEST
            )


class ForgotPasswordView(APIView):

    permission_classes = [AllowAny]
    throttle_classes = [IPScopedRateThrottle]
    throttle_scope = 'password_forgot'

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        User = get_user_model()
        user = User.objects.filter(
            email__iexact=serializer.validated_data['email'],
            is_active=True
        ).first()

        if user and user.has_usable_password():
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            query = urlencode({'uid': uid, 'token': token})
            reset_url = (
                f"{settings.FRONTEND_URL.rstrip('/')}/reset-password?{query}"
            )

            try:
                send_password_reset_email(user, reset_url)
            except Exception:
                logger.exception('Could not send password reset email.')

        return Response(
            {
                'message': (
                    'If an account exists for this email, a password reset '
                    'link will be sent.'
                )
            },
            status=status.HTTP_200_OK
        )


class ResetPasswordView(APIView):

    permission_classes = [AllowAny]
    throttle_classes = [IPScopedRateThrottle]
    throttle_scope = 'password_reset'

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        user = serializer.validated_data['user']
        new_password = serializer.validated_data['new_password']

        with transaction.atomic():
            user.set_password(new_password)
            user.save(update_fields=['password'])

            outstanding_tokens = OutstandingToken.objects.filter(user=user)

            for outstanding_token in outstanding_tokens:
                BlacklistedToken.objects.get_or_create(
                    token=outstanding_token
                )

        return Response(
            {'message': 'Password reset successfully.'},
            status=status.HTTP_200_OK
        )

class DeleteAccountView(APIView):

    permission_classes = [IsAuthenticated]

    def delete(self, request):
        user = request.user
        if user.role == 'owner' and user.buildings.exists():
            return Response(
                {'error': 'Cannot delete account while buildings exist. Please remove or archive your buildings first.'},
                status=status.HTTP_409_CONFLICT)

        if user.role == 'tenant' and user.rentals.exists():
            return Response(
                {'error': 'Cannot delete account while rental history exists.'},status=status.HTTP_409_CONFLICT)
        try:
            user.delete()
        except ProtectedError:
            return Response(
                {'error': 'Account cannot be deleted because related records exist.'},
                status=status.HTTP_409_CONFLICT)
        return Response({'message': 'Account deleted successfully'},status=status.HTTP_200_OK)


class ProfileView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserProfileSerializer(request.user)
        return Response(serializer.data)


class UpdateProfileView(APIView):

    permission_classes = [IsAuthenticated]

    def patch(self, request):
        serializer = UserProfileSerializer(
            request.user,data=request.data,partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ChangePasswordView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):
        old_password = request.data.get('old_password')
        new_password = request.data.get('new_password')
        user = request.user

        if not old_password or not new_password:
            return Response(
                {'error': 'Both old password and new password are required'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not user.check_password(old_password):
            return Response(
                {'error': 'Incorrect old password'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            validate_password(new_password, user)
        except Exception as error:
            from django.core.exceptions import ValidationError

            if isinstance(error, ValidationError):
                return Response(
                    {'error': error.messages},
                    status=status.HTTP_400_BAD_REQUEST
                )
            raise

        with transaction.atomic():
            user.set_password(new_password)
            user.save(update_fields=['password'])

            outstanding_tokens = OutstandingToken.objects.filter(user=user)

            for outstanding_token in outstanding_tokens:
                BlacklistedToken.objects.get_or_create(
                    token=outstanding_token
                )

        return Response(
            {'message': 'Password changed successfully'},
            status=status.HTTP_200_OK
        )


class LoginView(TokenObtainPairView):
    serializer_class = EmailTokenObtainPairSerializer
    throttle_classes = [IPScopedRateThrottle]
    throttle_scope = 'login'
