
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.db import IntegrityError, transaction

from rentals.models import Rental
from .models import Payment
from .serializers import PaymentSerializer
from .permissions import IsTenantRole, IsOwnerRole
from notifications.services import create_notification


class PaymentCreateView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRole]

    def post(self, request, rental_id):

        try:
            with transaction.atomic():
                rental = Rental.objects.select_for_update().filter(
                    id=rental_id,
                    office_space__building__owner=request.user,
                    status='approved'
                ).select_related(
                    'tenant',
                    'office_space',
                    'office_space__building'
                ).first()

                if not rental:
                    return Response(
                        {'error': 'Approved rental not found.'},
                        status=status.HTTP_404_NOT_FOUND
                    )

                serializer = PaymentSerializer(
                    data=request.data,
                    context={'rental': rental}
                )

                if not serializer.is_valid():
                    return Response(
                        serializer.errors,
                        status=status.HTTP_400_BAD_REQUEST
                    )

                payment = serializer.save(rental=rental)

                create_notification(
                    recipient=rental.tenant,
                    notification_type='payment',
                    title='New Payment Created',
                    message=(
                        f'A new {payment.payment_type} payment has been '
                        f'created for Office '
                        f'{rental.office_space.office_number}.'
                    )
                )

                return Response(
                    PaymentSerializer(payment).data,
                    status=status.HTTP_201_CREATED
                )

        except IntegrityError:
            return Response(
                {
                    'error': (
                        'A payment of this type and due date '
                        'already exists for this rental.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )


class TenantPaymentListView(APIView):

    permission_classes = [IsAuthenticated, IsTenantRole]

    def get(self, request):

        payments = Payment.objects.filter(
            rental__tenant=request.user
        ).select_related(
            'rental',
            'rental__tenant',
            'rental__office_space',
            'rental__office_space__building'
        ).order_by('-created_at')

        serializer = PaymentSerializer(
            payments,
            many=True
        )

        return Response(serializer.data)


class OwnerPaymentListView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRole]

    def get(self, request):

        payments = Payment.objects.filter(
            rental__office_space__building__owner=request.user
        ).select_related(
            'rental',
            'rental__tenant',
            'rental__office_space',
            'rental__office_space__building'
        ).order_by('-created_at')

        serializer = PaymentSerializer(
            payments,
            many=True
        )

        return Response(serializer.data)


class PaymentUpdateView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRole]

    def patch(self, request, payment_id):

        rental_id = Payment.objects.filter(
            id=payment_id,
            rental__office_space__building__owner=request.user
        ).values_list('rental_id', flat=True).first()

        if not rental_id:
            return Response(
                {'error': 'Payment not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            with transaction.atomic():
                # Lock the rental before the payment so payment creation and
                # updates use one consistent lock order for this rental.
                rental = Rental.objects.select_for_update().filter(
                    id=rental_id,
                    office_space__building__owner=request.user
                ).select_related(
                    'tenant',
                    'office_space',
                    'office_space__building'
                ).first()

                payment = Payment.objects.select_for_update().filter(
                    id=payment_id,
                    rental=rental
                ).first()

                if not payment:
                    return Response(
                        {'error': 'Payment not found.'},
                        status=status.HTTP_404_NOT_FOUND
                    )

                # Prevent modification of completed payments
                if payment.status == 'paid':
                    return Response(
                        {
                            'error': (
                                'Paid payment records cannot be modified.'
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                old_status = payment.status

                serializer = PaymentSerializer(
                    payment,
                    data=request.data,
                    partial=True,
                    context={'rental': rental}
                )

                if not serializer.is_valid():
                    return Response(
                        serializer.errors,
                        status=status.HTTP_400_BAD_REQUEST
                    )

                updated_payment = serializer.save()

                # Notify tenant when payment is marked as paid
                if (
                    old_status != 'paid'
                    and updated_payment.status == 'paid'
                ):
                    create_notification(
                        recipient=rental.tenant,
                        notification_type='payment',
                        title='Payment Received',
                        message=(
                            f'Your payment for Office '
                            f'{rental.office_space.office_number} '
                            f'has been marked as paid.'
                        )
                    )

                # Notify tenant when payment becomes overdue
                if (
                    old_status != 'overdue'
                    and updated_payment.status == 'overdue'
                ):
                    create_notification(
                        recipient=rental.tenant,
                        notification_type='payment',
                        title='Payment Overdue',
                        message=(
                            f'Your payment for Office '
                            f'{rental.office_space.office_number} '
                            f'is overdue.'
                        )
                    )

                return Response(
                    PaymentSerializer(updated_payment).data,
                    status=status.HTTP_200_OK
                )

        except IntegrityError:
            return Response(
                {
                    'error': (
                        'A payment of this type and due date '
                        'already exists for this rental.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )
