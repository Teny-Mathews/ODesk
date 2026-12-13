
from rest_framework import serializers
from django.utils import timezone

from .models import Rental
from .date_utils import calculate_rental_end_date
from accounts.models import User
from buildings.models import Building, OfficeSpace


class RentalBuildingSerializer(serializers.ModelSerializer):

    class Meta:
        model = Building
        fields = [
            'id',
            'building_name',
            'address',
            'city',
            'district',
            'state',
            'pincode',
        ]


class RentalOfficeSerializer(serializers.ModelSerializer):

    building = RentalBuildingSerializer(read_only=True)

    class Meta:
        model = OfficeSpace
        fields = [
            'id',
            'office_number',
            'area_sqft',
            'monthly_rent',
            'security_deposit',
            'status',
            'building',
        ]


class RentalTenantSerializer(serializers.ModelSerializer):

    class Meta:
        model = User
        fields = [
            'id',
            'first_name',
            'last_name',
            'username',
            'email',
        ]


class RentalSerializer(serializers.ModelSerializer):

    office_space_details = RentalOfficeSerializer(
        source='office_space',
        read_only=True
    )
    tenant_details = RentalTenantSerializer(
        source='tenant',
        read_only=True
    )
    end_date = serializers.SerializerMethodField()

    class Meta:
        model = Rental

        fields = [
            'id',
            'tenant',
            'office_space',
            'office_space_details',
            'tenant_details',
            'start_date',
            'end_date',
            'duration_months',
            'monthly_rent',
            'security_deposit',
            'status',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'tenant',
            'monthly_rent',
            'security_deposit',
            'status',
            'created_at',
            'updated_at',
        ]

    # Validate rental duration
    def validate_duration_months(self, value):

        if value < 1:
            raise serializers.ValidationError(
                'Rental duration must be at least 1 month.'
            )

        return value

    def get_end_date(self, obj):
        return calculate_rental_end_date(
            obj.start_date,
            obj.duration_months
        )

    # Validate rental start date
    def validate_start_date(self, value):

        if value < timezone.localdate():
            raise serializers.ValidationError(
                'Start date cannot be in the past.'
            )

        return value

    # Validate office availability
    def validate_office_space(self, value):

        if value.status != 'available':
            raise serializers.ValidationError(
                'This office is not available for rent.'
            )

        return value
