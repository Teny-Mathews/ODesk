
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone

from .models import MaintenanceRequest
from .serializers import (
    MaintenanceRequestSerializer,
    MaintenanceUpdateSerializer
)

from .permissions import IsTenantRole, IsOwnerRole
from rentals.models import Rental
from rentals.date_utils import rental_period_is_current
from notifications.services import create_notification


class MaintenanceCreateView(APIView):

    permission_classes = [IsAuthenticated, IsTenantRole]

    def post(self, request):

        office_space_id = request.data.get('office_space')

        # Tenant must currently have an approved rental.

        today = timezone.localdate()
        rentals = Rental.objects.filter(
            tenant=request.user,
            office_space_id=office_space_id,
            status='approved',
            start_date__lte=today
        ).select_related(
            'office_space',
            'office_space__building',
            'office_space__building__owner'
        )
        rental = next(
            (
                rental for rental in rentals
                if rental_period_is_current(rental, today)
            ),
            None
        )

        if not rental:
            return Response(
                {
                    'error': (
                        'You must have an approved rental for this '
                        'office to submit a maintenance request.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = MaintenanceRequestSerializer(
            data=request.data
        )

        if serializer.is_valid():

            maintenance = serializer.save(
                tenant=request.user
            )

            # Notify the building owner.

            create_notification(
                recipient=rental.office_space.building.owner,
                notification_type='maintenance',
                title='New Maintenance Request',
                message=(
                    f'{request.user.username} submitted a maintenance '
                    f'request for Office '
                    f'{rental.office_space.office_number}.'
                )
            )

            return Response(
                MaintenanceRequestSerializer(maintenance).data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class TenantMaintenanceListView(APIView):

    permission_classes = [IsAuthenticated, IsTenantRole]

    def get(self, request):

        maintenance = MaintenanceRequest.objects.filter(
            tenant=request.user
        ).select_related(
            'tenant',
            'office_space',
            'office_space__building'
        ).order_by('-created_at')

        serializer = MaintenanceRequestSerializer(
            maintenance,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


class OwnerMaintenanceListView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRole]

    def get(self, request):

        maintenance = MaintenanceRequest.objects.filter(
            office_space__building__owner=request.user
        ).select_related(
            'tenant',
            'office_space',
            'office_space__building'
        ).order_by('-created_at')

        serializer = MaintenanceRequestSerializer(
            maintenance,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


class MaintenanceDetailView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, pk):

        maintenance = MaintenanceRequest.objects.select_related(
            'tenant',
            'office_space',
            'office_space__building'
        )

        if getattr(request.user, 'role', None) == 'tenant':
            maintenance = maintenance.filter(tenant=request.user)
        elif getattr(request.user, 'role', None) == 'owner':
            maintenance = maintenance.filter(
                office_space__building__owner=request.user
            )
        else:
            maintenance = maintenance.none()

        request_item = maintenance.filter(id=pk).first()

        if not request_item:
            return Response(
                {'error': 'Maintenance request not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response(
            MaintenanceRequestSerializer(request_item).data,
            status=status.HTTP_200_OK
        )


class MaintenanceUpdateView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRole]

    def patch(self, request, pk):

        maintenance = MaintenanceRequest.objects.filter(
            id=pk,
            office_space__building__owner=request.user
        ).select_related(
            'tenant',
            'office_space',
            'office_space__building'
        ).first()

        if not maintenance:
            return Response(
                {'error': 'Maintenance request not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        old_status = maintenance.status

        serializer = MaintenanceUpdateSerializer(
            maintenance,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():

            updated_maintenance = serializer.save()

            # Notify tenant when the status changes.

            if old_status != updated_maintenance.status:

                status_messages = {
                    'in_progress': 'Your maintenance request is now in progress.',
                    'completed': 'Your maintenance request has been completed.',
                    'rejected': 'Your maintenance request has been rejected.',
                }

                message = status_messages.get(
                    updated_maintenance.status
                )

                if message:
                    create_notification(
                        recipient=updated_maintenance.tenant,
                        notification_type='maintenance',
                        title='Maintenance Request Updated',
                        message=(
                            f'{message} Office '
                            f'{updated_maintenance.office_space.office_number}.'
                        )
                    )

            return Response(
                MaintenanceRequestSerializer(
                    updated_maintenance
                ).data,
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class TenantMaintenanceCancelView(APIView):

    permission_classes = [IsAuthenticated, IsTenantRole]

    def patch(self, request, pk):

        maintenance = MaintenanceRequest.objects.filter(
            id=pk,
            tenant=request.user
        ).select_related(
            'office_space',
            'office_space__building',
            'office_space__building__owner'
        ).first()

        if not maintenance:
            return Response(
                {'error': 'Maintenance request not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        if maintenance.status != 'pending':
            return Response(
                {
                    'error': (
                        'Only pending maintenance requests '
                        'can be cancelled.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        maintenance.status = 'cancelled'
        maintenance.save()

        # Notify owner when tenant cancels the request.

        create_notification(
            recipient=maintenance.office_space.building.owner,
            notification_type='maintenance',
            title='Maintenance Request Cancelled',
            message=(
                f'{request.user.username} cancelled the maintenance '
                f'request for Office '
                f'{maintenance.office_space.office_number}.'
            )
        )

        serializer = MaintenanceRequestSerializer(
            maintenance
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )
