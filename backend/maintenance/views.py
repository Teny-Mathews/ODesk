from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from .models import MaintenanceRequest
from .serializers import MaintenanceRequestSerializer, MaintenanceUpdateSerializer
from .permissions import IsTenantRole, IsOwnerRole
from rentals.models import Rental


class MaintenanceCreateView(APIView):

    permission_classes = [IsAuthenticated, IsTenantRole]

    def post(self, request):

        office_space_id = request.data.get('office_space')

        rental = Rental.objects.filter(
            tenant=request.user,
            office_space_id=office_space_id,
            status='approved'
        ).exists()

        if not rental:
            return Response(
                {"error": "You must have an approved rental for this office to submit a maintenance request."},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = MaintenanceRequestSerializer(data=request.data)

        if serializer.is_valid():
            serializer.save(tenant=request.user)

            return Response(serializer.data, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class TenantMaintenanceListView(APIView):

    permission_classes = [IsAuthenticated, IsTenantRole]

    def get(self, request):

        maintenance = MaintenanceRequest.objects.filter(tenant=request.user)

        serializer = MaintenanceRequestSerializer(maintenance, many=True)

        return Response(serializer.data, status=status.HTTP_200_OK)


class OwnerMaintenanceListView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRole]

    def get(self, request):

        maintenance = MaintenanceRequest.objects.filter(
            office_space__building__owner=request.user
        )

        serializer = MaintenanceRequestSerializer(maintenance, many=True)

        return Response(serializer.data, status=status.HTTP_200_OK)


class MaintenanceUpdateView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRole]

    def patch(self, request, pk):

        maintenance = MaintenanceRequest.objects.filter(
            id=pk,
            office_space__building__owner=request.user
        ).first()

        if not maintenance:
            return Response(
                {"error": "Maintenance request not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = MaintenanceUpdateSerializer(
            maintenance,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()

            return Response(serializer.data, status=status.HTTP_200_OK)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class TenantMaintenanceCancelView(APIView):

    permission_classes = [IsAuthenticated, IsTenantRole]

    def patch(self, request, pk):

        maintenance = MaintenanceRequest.objects.filter(
            id=pk,
            tenant=request.user
        ).first()

        if not maintenance:
            return Response(
                {"error": "Maintenance request not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if maintenance.status != 'pending':
            return Response(
                {"error": "Only pending maintenance requests can be cancelled."},
                status=status.HTTP_400_BAD_REQUEST
            )

        maintenance.status = 'cancelled'
        maintenance.save()

        serializer = MaintenanceRequestSerializer(maintenance)

        return Response(serializer.data, status=status.HTTP_200_OK)