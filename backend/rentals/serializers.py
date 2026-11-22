from rest_framework import serializers
from django.utils import timezone
from .models import Rental


class RentalSerializer(serializers.ModelSerializer):

    class Meta:
        model = Rental
        fields = [
            'id',
            'tenant',
            'office_space',
            'start_date',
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

    def validate_duration_months(self, value):
        if value < 1:
            raise serializers.ValidationError('Rental duration must be at least 1 month.')
        return value

    def validate_start_date(self, value):
        if value < timezone.localdate():
            raise serializers.ValidationError('Start date cannot be in the past.')
        return value