
from django.db import IntegrityError, transaction

from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from buildings.models import OfficeSpace
from .models import Rental
from .serializers import RentalSerializer
from .permissions import IsTenantRole, IsOwnerRole
from notifications.services import create_notification


# --------------------------------------------------
# TENANT: CREATE RENTAL REQUEST
# --------------------------------------------------

class RentalRequestCreateView(APIView):

    permission_classes = [IsAuthenticated, IsTenantRole]

    def post(self, request):

        office_id = request.data.get('office_space')

        try:
            with transaction.atomic():
                office = OfficeSpace.objects.select_for_update().filter(
                    id=office_id
                ).select_related('building', 'building__owner').first()

                if not office:
                    return Response(
                        {'error': 'Office space not found.'},
                        status=status.HTTP_404_NOT_FOUND
                    )

                if office.status != 'available':
                    return Response(
                        {'error': 'This office is not available for rent.'},
                        status=status.HTTP_400_BAD_REQUEST
                    )

                existing_rental = Rental.objects.filter(
                    tenant=request.user,
                    office_space=office,
                    status__in=['pending', 'approved']
                ).exists()

                if existing_rental:
                    return Response(
                        {
                            'error': (
                                'You already have a rental request '
                                'for this office.'
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                serializer = RentalSerializer(data=request.data)

                if not serializer.is_valid():
                    return Response(
                        serializer.errors,
                        status=status.HTTP_400_BAD_REQUEST
                    )

                rental = serializer.save(
                    tenant=request.user,
                    office_space=office,
                    monthly_rent=office.monthly_rent,
                    security_deposit=office.security_deposit
                )

                create_notification(
                    recipient=office.building.owner,
                    notification_type='rental',
                    title='New Rental Request',
                    message=(
                        f'{request.user.username} has requested to rent '
                        f'Office {office.office_number}.'
                    )
                )

                return Response(
                    RentalSerializer(rental).data,
                    status=status.HTTP_201_CREATED
                )

        except IntegrityError:
            return Response(
                {
                    'error': (
                        'You already have a rental request '
                        'for this office.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )


# --------------------------------------------------
# TENANT: VIEW OWN RENTALS
# --------------------------------------------------

class TenantRentalListView(APIView):

    permission_classes = [IsAuthenticated, IsTenantRole]

    def get(self, request):

        rentals = Rental.objects.filter(
            tenant=request.user
        ).select_related(
            'tenant',
            'office_space',
            'office_space__building'
        ).order_by('-created_at')

        serializer = RentalSerializer(
            rentals,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


# --------------------------------------------------
# OWNER: VIEW RENTAL REQUESTS AND RENTALS
# --------------------------------------------------

class OwnerRentalListView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRole]

    def get(self, request):

        rentals = Rental.objects.filter(
            office_space__building__owner=request.user
        ).select_related(
            'tenant',
            'office_space',
            'office_space__building'
        ).order_by('-created_at')

        serializer = RentalSerializer(
            rentals,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


# --------------------------------------------------
# OWNER: APPROVE OR REJECT RENTAL REQUEST
# --------------------------------------------------

class RentalApprovalView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRole]

    def post(self, request, pk):

        action = request.data.get('action')

        if action not in ['approve', 'reject']:
            return Response(
                {'error': 'Action must be approve or reject.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        office_id = Rental.objects.filter(
            id=pk,
            office_space__building__owner=request.user
        ).values_list(
            'office_space_id',
            flat=True
        ).first()

        if not office_id:
            return Response(
                {'error': 'Rental request not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        with transaction.atomic():

            office = OfficeSpace.objects.select_for_update().filter(
                id=office_id
            ).first()

            if not office:
                return Response(
                    {'error': 'Rental request not found.'},
                    status=status.HTTP_404_NOT_FOUND
                )

            rental = Rental.objects.select_for_update().filter(
                id=pk,
                office_space__building__owner=request.user
            ).first()

            if not rental or rental.office_space_id != office.id:
                return Response(
                    {'error': 'Rental request not found.'},
                    status=status.HTTP_404_NOT_FOUND
                )

            if rental.status != 'pending':
                return Response(
                    {'error': 'This request is already processed.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if action == 'approve':

                if office.status != 'available':
                    return Response(
                        {
                            'error': 'This office is no longer available.'
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                # Approve selected rental
                rental.status = 'approved'
                rental.save(update_fields=['status', 'updated_at'])

                # Change office status
                office.status = 'rented'
                office.save(update_fields=['status'])

                # Notify tenant
                create_notification(
                    recipient=rental.tenant,
                    notification_type='rental',
                    title='Rental Approved',
                    message=(
                        f'Your rental request for Office '
                        f'{office.office_number} has been approved.'
                    )
                )

                # Reject other pending requests for the same office
                other_rentals = Rental.objects.filter(
                    office_space=office,
                    status='pending'
                ).exclude(
                    id=rental.id
                )

                for other_rental in other_rentals:

                    other_rental.status = 'rejected'
                    other_rental.save(
                        update_fields=['status', 'updated_at']
                    )

                    create_notification(
                        recipient=other_rental.tenant,
                        notification_type='rental',
                        title='Rental Rejected',
                        message=(
                            f'Your rental request for Office '
                            f'{office.office_number} has been rejected '
                            f'because the office was rented to another tenant.'
                        )
                    )

                return Response(
                    {'message': 'Rental request approved.'},
                    status=status.HTTP_200_OK
                )

            # Reject selected rental
            rental.status = 'rejected'
            rental.save(update_fields=['status', 'updated_at'])

            create_notification(
                recipient=rental.tenant,
                notification_type='rental',
                title='Rental Rejected',
                message=(
                    f'Your rental request for Office '
                    f'{office.office_number} has been rejected.'
                )
            )

            return Response(
                {'message': 'Rental request rejected.'},
                status=status.HTTP_200_OK
            )


# --------------------------------------------------
# TENANT: CANCEL PENDING RENTAL REQUEST
# --------------------------------------------------

class RentalCancelView(APIView):

    permission_classes = [IsAuthenticated, IsTenantRole]

    def post(self, request, pk):

        with transaction.atomic():

            rental = Rental.objects.select_for_update().filter(
                id=pk,
                tenant=request.user
            ).first()

            if not rental:
                return Response(
                    {'error': 'Rental request not found.'},
                    status=status.HTTP_404_NOT_FOUND
                )

            if rental.status != 'pending':
                return Response(
                    {
                        'error': 'Only pending rental requests can be cancelled.'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            rental.status = 'cancelled'
            rental.save(update_fields=['status', 'updated_at'])

            create_notification(
                recipient=rental.office_space.building.owner,
                notification_type='rental',
                title='Rental Request Cancelled',
                message=(
                    f'{request.user.username} has cancelled their '
                    f'rental request for Office '
                    f'{rental.office_space.office_number}.'
                )
            )

        return Response(
            {'message': 'Rental request cancelled successfully.'},
            status=status.HTTP_200_OK
        )
