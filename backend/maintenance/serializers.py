
from rest_framework import serializers
from .models import MaintenanceRequest
from accounts.models import User
from buildings.models import Building, OfficeSpace


class MaintenanceBuildingSerializer(serializers.ModelSerializer):

    class Meta:
        model = Building
        fields = ['id', 'building_name', 'address', 'city', 'state']


class MaintenanceOfficeSerializer(serializers.ModelSerializer):

    building = MaintenanceBuildingSerializer(read_only=True)

    class Meta:
        model = OfficeSpace
        fields = ['id', 'office_number', 'building']


class MaintenanceTenantSerializer(serializers.ModelSerializer):

    class Meta:
        model = User
        fields = ['id', 'first_name', 'last_name', 'username', 'email']


class MaintenanceRequestSerializer(serializers.ModelSerializer):

    office_space_details = MaintenanceOfficeSerializer(
        source='office_space',
        read_only=True
    )
    tenant_details = MaintenanceTenantSerializer(
        source='tenant',
        read_only=True
    )

    class Meta:
        model = MaintenanceRequest

        fields = [
            'id',
            'tenant',
            'tenant_details',
            'office_space',
            'office_space_details',
            'title',
            'description',
            'category',
            'priority',
            'status',
            'image',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'tenant',
            'status',
            'created_at',
            'updated_at',
        ]


class MaintenanceUpdateSerializer(serializers.ModelSerializer):

    class Meta:
        model = MaintenanceRequest

        fields = [
            'status',
            'priority',
        ]

    def validate_status(self, value):

        current_status = self.instance.status

        allowed_transitions = {
            'pending': ['in_progress', 'rejected'],
            'in_progress': ['completed', 'rejected'],
        }

        if value == current_status:
            return value

        allowed = allowed_transitions.get(current_status, [])

        if value not in allowed:
            raise serializers.ValidationError(
                f'Cannot change maintenance status from '
                f'{current_status} to {value}.'
            )

        return value
