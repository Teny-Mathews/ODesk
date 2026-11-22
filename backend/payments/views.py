from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from rentals.models import Rental
from .models import Payment
from .serializers import PaymentSerializer


class PaymentCreateView(APIView):

    permission_classes = [IsAuthenticated]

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
            context={'rental': rental})

        if serializer.is_valid():
            serializer.save(rental=rental)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class TenantPaymentListView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        if request.user.role != 'tenant':
            return Response(
                {'error': 'Only tenants can view their payments.'},status=status.HTTP_403_FORBIDDEN)
        payments = Payment.objects.filter(rental__tenant=request.user).order_by('-created_at')
        serializer = PaymentSerializer(payments, many=True)
        return Response(serializer.data)


class OwnerPaymentListView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        if request.user.role != 'owner':
            return Response(
                {'error': 'Only owners can view their rental payments.'},status=status.HTTP_403_FORBIDDEN)
        payments = Payment.objects.filter(
            rental__office_space__building__owner=request.user).order_by('-created_at')
        serializer = PaymentSerializer(payments, many=True)
        return Response(serializer.data)