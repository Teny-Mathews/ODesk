import re
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
from rest_framework import serializers
from accounts.models import User
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import authenticate


class RegisterSerializer(serializers.ModelSerializer):

    username = serializers.CharField(required=False, allow_blank=True)
    password = serializers.CharField(write_only=True)
    confirm_password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = [
            'username',
            'first_name',
            'last_name',
            'email',
            'dob',
            'phone',
            'password',
            'confirm_password',
            'role',
        ]

    def validate(self, data):
        password = data.get('password')
        confirm_password = data.get('confirm_password')

        if password != confirm_password:
            raise serializers.ValidationError(
                {'confirm_password': 'Passwords do not match'}
            )

        validate_password(password)

        return data

    def validate_email(self, value):
        normalized_email = value.strip().lower()

        if User.objects.filter(email__iexact=normalized_email).exists():
            raise serializers.ValidationError(
                'A user with this email address already exists.'
            )

        return normalized_email

    def create(self, validated_data):
        validated_data.pop('confirm_password')

        email = validated_data.get('email', '')
        base_username = email.split('@')[0]

        base_username = re.sub(
            r'[^a-zA-Z0-9._-]',
            '',
            base_username
        )

        if not base_username:
            base_username = 'user'

        username = base_username[:150]
        counter = 1

        while User.objects.filter(username=username).exists():
            suffix = str(counter)
            username = f"{base_username[:150-len(suffix)]}{suffix}"
            counter += 1

        validated_data['username'] = username

        user = User.objects.create_user(**validated_data)

        return user


class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):

    def validate(self, attrs):
        login_value = attrs.get('username')

        if '@' in login_value:
            matching_users = list(
                User.objects.filter(email__iexact=login_value)[:2]
            )

            if len(matching_users) == 1:
                user = matching_users[0]
                attrs['username'] = user.username
            elif len(matching_users) > 1:
                # Do not choose an arbitrary account if legacy data contains
                # case-insensitive duplicates before the uniqueness constraint.
                attrs['username'] = ''

        return super().validate(attrs)


class UserProfileSerializer(serializers.ModelSerializer):

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'first_name',
            'last_name',
            'email',
            'dob',
            'phone',
            'role',
        ]
        read_only_fields = ['id', 'username', 'email', 'role']


class ForgotPasswordSerializer(serializers.Serializer):

    email = serializers.EmailField()


class ResetPasswordSerializer(serializers.Serializer):

    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(
        write_only=True,
        trim_whitespace=False
    )

    def validate(self, data):
        try:
            user_id = force_str(urlsafe_base64_decode(data['uid']))
            user = User._default_manager.get(pk=user_id)
        except (TypeError, ValueError, OverflowError, UnicodeDecodeError,
                User.DoesNotExist):
            raise serializers.ValidationError({
                'token': 'Invalid or expired password reset link.'
            })

        if (
            not user.is_active
            or not default_token_generator.check_token(user, data['token'])
        ):
            raise serializers.ValidationError({
                'token': 'Invalid or expired password reset link.'
            })

        try:
            validate_password(data['new_password'], user)
        except DjangoValidationError as error:
            raise serializers.ValidationError({
                'new_password': error.messages
            })

        data['user'] = user
        return data
