from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from rentals.models import Rental
from .models import Payment
from .serializers import PaymentSerializer
from .permissions import IsTenantRole, IsOwnerRole
from notifications.services import create_notification


class PaymentCreateView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRole]

    def post(self, request, rental_id):

        rental = Rental.objects.filter(
            id=rental_id,
            office_space__building__owner=request.user,
            status='approved'
        ).first()

        if not rental:
            return Response(
                {'error': 'Rental not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = PaymentSerializer(
            data=request.data,
            context={'rental': rental}
            )

        if serializer.is_valid():
            serializer.save(rental=rental)

            create_notification(
                recipient=rental.tenant,
                notification_type='payment',
                title='New Payment Created',
                message=f'Your owner has created a new payment for Office {rental.office_space.office_number}.'
            )

            return Response(
                serializer.data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class TenantPaymentListView(APIView):

    permission_classes = [IsAuthenticated, IsTenantRole]

    def get(self, request):

        payments = Payment.objects.filter(
            rental__tenant=request.user
        ).order_by('-created_at')

        serializer = PaymentSerializer(payments, many=True)

        return Response(serializer.data)


class OwnerPaymentListView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRole]

    def get(self, request):

        payments = Payment.objects.filter(
            rental__office_space__building__owner=request.user
        ).order_by('-created_at')

        serializer = PaymentSerializer(payments, many=True)

        return Response(serializer.data)

    

class PaymentUpdateView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRole]

    def patch(self, request, payment_id):

        payment = Payment.objects.filter(
            id=payment_id,
            rental__office_space__building__owner=request.user
        ).first()

        if not payment:
            return Response(
                {'error': 'Payment not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        old_status = payment.status

        serializer = PaymentSerializer(
            payment,
            data=request.data,
            partial=True,
            context={'rental': payment.rental}
        )

        if serializer.is_valid():
            updated_payment = serializer.save()

            if old_status != 'paid' and updated_payment.status == 'paid':

                create_notification(
                    recipient=payment.rental.tenant,
                    notification_type='payment',
                    title='Payment Received',
                    message=f'Your payment for Office {payment.rental.office_space.office_number} has been marked as paid.'
                )

            if old_status != 'overdue' and updated_payment.status == 'overdue':

                create_notification(
                    recipient=payment.rental.tenant,
                    notification_type='payment',
                    title='Payment Overdue',
                    message=f'Your payment for Office {payment.rental.office_space.office_number} is overdue.'
                )

            return Response(
                serializer.data,
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )