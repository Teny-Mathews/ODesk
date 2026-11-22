from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.db import transaction
from buildings.models import OfficeSpace
from .models import Rental
from .serializers import RentalSerializer


class RentalRequestCreateView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        if request.user.role != 'tenant':
            return Response({'error': 'Only tenants can request rentals.'},status=status.HTTP_403_FORBIDDEN)
        
        office_id = request.data.get('office_space')
        office = OfficeSpace.objects.filter(id=office_id).first()

        if not office:
            return Response({'error': 'Office space not found.'},status=status.HTTP_404_NOT_FOUND)

        if office.status != 'available':
            return Response(
                {'error': 'This office is not available for rent.'},
                status=status.HTTP_400_BAD_REQUEST)

        existing_rental = Rental.objects.filter(tenant=request.user,
            office_space=office,status__in=['pending', 'approved']).exists()

        if existing_rental:
            return Response(
                {'error': 'You already have a rental request for this office.'},
                status=status.HTTP_400_BAD_REQUEST)
        serializer = RentalSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(tenant=request.user,office_space=office,
                monthly_rent=office.monthly_rent,security_deposit=office.security_deposit)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class TenantRentalListView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != 'tenant':
            return Response({'error': 'Only tenants can view their rentals.'},status=status.HTTP_403_FORBIDDEN)
        rentals = Rental.objects.filter(tenant=request.user).order_by('-created_at')
        serializer = RentalSerializer(rentals, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class OwnerRentalListView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != 'owner':
            return Response({'error': 'Only owners can view rental requests.'},status=status.HTTP_403_FORBIDDEN)
        rentals = Rental.objects.filter(
            office_space__building__owner=request.user).order_by('-created_at')
        serializer = RentalSerializer(rentals, many=True)
        return Response(serializer.data,status=status.HTTP_200_OK)



class RentalApprovalView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):

        if request.user.role != 'owner':
            return Response(
                {'error': 'Only owners can manage rental requests.'},status=status.HTTP_403_FORBIDDEN)

        action = request.data.get('action')

        if action not in ['approve', 'reject']:
            return Response(
                {'error': 'Action must be approve or reject.'},status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():

            rental = Rental.objects.filter(id=pk,office_space__building__owner=request.user).first()

            if not rental:
                return Response(
                    {'error': 'Rental request not found.'},status=status.HTTP_404_NOT_FOUND)

            if rental.status != 'pending':
                return Response(
                    {'error': 'This request is already processed.'},status=status.HTTP_400_BAD_REQUEST)

            if action == 'approve':

                office = OfficeSpace.objects.get(id=rental.office_space_id)

                if office.status != 'available':
                    return Response(
                        {'error': 'This office is no longer available.'},status=status.HTTP_400_BAD_REQUEST)

                office.status = 'rented'
                office.save()

                rental.status = 'approved'
                rental.save()

                Rental.objects.filter(
                    office_space=office,status='pending').exclude(id=rental.id).update(status='rejected')

                return Response({'message': 'Rental request approved.'},status=status.HTTP_200_OK)

            rental.status = 'rejected'
            rental.save()
            return Response({'message': 'Rental request rejected.'},status=status.HTTP_200_OK)


class RentalCancelView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):

        if request.user.role != 'tenant':
            return Response(
                {'error': 'Only tenants can cancel rental requests.'},status=status.HTTP_403_FORBIDDEN)

        rental = Rental.objects.filter(id=pk, tenant=request.user).first()

        if not rental:
            return Response(
                {'error': 'Rental request not found.'},status=status.HTTP_404_NOT_FOUND)

        if rental.status != 'pending':
            return Response(
                {'error': 'Only pending rental requests can be cancelled.'},status=status.HTTP_400_BAD_REQUEST)

        rental.status = 'cancelled'
        rental.save()

        return Response(
            {'message': 'Rental request cancelled successfully.'},status=status.HTTP_200_OK)