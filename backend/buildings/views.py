from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.shortcuts import get_object_or_404
from django.db.models.deletion import ProtectedError
from decimal import Decimal, InvalidOperation

from .models import Building, OfficeSpace, BuildingImage, OfficeImage, Amenity
from .serializers import (
    BuildingSerializer,
    OfficeSpaceSerializer,
    BuildingImageSerializer,
    OfficeImageSerializer,
    AmenitySerializer,
    BuildingAmenitySerializer,
    OfficeAmenitySerializer,
    BuildingBrowseSerializer,
    BuildingBrowseDetailSerializer,
    OfficeBrowseSerializer,
    OfficeBrowseDetailSerializer
)

from .permissions import IsOwnerRoleForWrite, IsTenantRole
from rentals.models import Rental


class BuildingListCreateView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRoleForWrite]

    def get(self, request):
        buildings = Building.objects.filter(owner=request.user)
        serializer = BuildingSerializer(buildings, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = BuildingSerializer(data=request.data)

        if serializer.is_valid():
            serializer.save(owner=request.user)
            return Response(serializer.data,status=status.HTTP_201_CREATED)
        return Response(serializer.errors,status=status.HTTP_400_BAD_REQUEST)


class BuildingDetailView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRoleForWrite]

    def get_building(self, request, pk):
        return get_object_or_404(Building,id=pk,owner=request.user)

    def get(self, request, pk):
        building = self.get_building(request, pk)
        serializer = BuildingSerializer(building)
        return Response(serializer.data)

    def put(self, request, pk):
        building = self.get_building(request, pk)
        serializer = BuildingSerializer(building, data=request.data)

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors,status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request, pk):
        building = self.get_building(request, pk)
        serializer = BuildingSerializer(building,data=request.data,partial=True)

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors,status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        building = self.get_building(request, pk)

        try:
            building.delete()
        except ProtectedError:
            return Response(
                {'error': 'Cannot delete building because office spaces are associated with it.'},
                status=status.HTTP_409_CONFLICT)

        return Response({'message': 'Building deleted successfully'},status=status.HTTP_200_OK)


class OfficeSpaceListCreateView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRoleForWrite]

    def get_building(self, request, building_id):
        return get_object_or_404(Building,id=building_id,owner=request.user)

    def get(self, request, building_id):
        building = self.get_building(request, building_id)
        offices = OfficeSpace.objects.filter(building=building)
        serializer = OfficeSpaceSerializer(offices, many=True)
        return Response(serializer.data)

    def post(self, request, building_id):
        building = self.get_building(request, building_id)
        serializer = OfficeSpaceSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(building=building)
            return Response(serializer.data,status=status.HTTP_201_CREATED)
        return Response(serializer.errors,status=status.HTTP_400_BAD_REQUEST)


class OfficeSpaceDetailView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRoleForWrite]

    def get_office(self, building_id, pk, user):
        return get_object_or_404(OfficeSpace,id=pk,building_id=building_id,building__owner=user)

    def get(self, request, building_id, pk):
        office = self.get_office(building_id, pk, request.user)
        serializer = OfficeSpaceSerializer(office)
        return Response(serializer.data)

    def put(self, request, building_id, pk):
        office = self.get_office(building_id, pk, request.user)
        serializer = OfficeSpaceSerializer(office,data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors,status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request, building_id, pk):
        office = self.get_office(building_id, pk, request.user)
        serializer = OfficeSpaceSerializer(office,data=request.data,partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors,status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, building_id, pk):
        office = self.get_office(building_id, pk, request.user)

        try:
            office.delete()
        except ProtectedError:
            return Response(
                {'error': 'Cannot delete office because rental records are associated with it.'},
                status=status.HTTP_409_CONFLICT)
        return Response({'message': 'Office deleted successfully'},status=status.HTTP_200_OK)


class BuildingImageListCreateView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRoleForWrite]

    def get_building(self, building_id, user):
        return get_object_or_404(Building,id=building_id,owner=user)

    def get(self, request, building_id):
        building = self.get_building(building_id, request.user)
        images = BuildingImage.objects.filter(building=building)
        serializer = BuildingImageSerializer(images, many=True)
        return Response(serializer.data)

    def post(self, request, building_id):
        building = self.get_building(building_id, request.user)
        serializer = BuildingImageSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(building=building)
            return Response(serializer.data,status=status.HTTP_201_CREATED)
        return Response(serializer.errors,status=status.HTTP_400_BAD_REQUEST)


class BuildingImageDetailView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRoleForWrite]

    def get_image(self, building_id, pk, user):
        return get_object_or_404(BuildingImage,id=pk,building_id=building_id,building__owner=user)

    def get(self, request, building_id, pk):
        image = self.get_image(building_id, pk, request.user)
        serializer = BuildingImageSerializer(image)
        return Response(serializer.data)

    def delete(self, request, building_id, pk):
        image = get_object_or_404(
            BuildingImage,id=pk,building__id=building_id,building__owner=request.user)

        image.delete()

        return Response({'message': 'Building image deleted successfully'},status=status.HTTP_200_OK)


class OfficeImageListCreateView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRoleForWrite]

    def get_office(self, building_id, office_id, user):
        return get_object_or_404(
            OfficeSpace,id=office_id,building_id=building_id,building__owner=user)

    def get(self, request, building_id, office_id):
        office = self.get_office(building_id, office_id, request.user)
        images = OfficeImage.objects.filter(office_space=office)
        serializer = OfficeImageSerializer(images, many=True)
        return Response(serializer.data)

    def post(self, request, building_id, office_id):
        office = self.get_office(building_id, office_id, request.user)
        serializer = OfficeImageSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(office_space=office)
            return Response(serializer.data,status=status.HTTP_201_CREATED)
        return Response(serializer.errors,status=status.HTTP_400_BAD_REQUEST)


class OfficeImageDetailView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRoleForWrite]

    def get_image(self, building_id, office_id, pk, user):
        return get_object_or_404(
            OfficeImage,
            id=pk,
            office_space_id=office_id,
            office_space__building_id=building_id,
            office_space__building__owner=user
        )

    def get(self, request, building_id, office_id, pk):
        image = self.get_image(
            building_id,
            office_id,
            pk,
            request.user
        )
        serializer = OfficeImageSerializer(image)
        return Response(serializer.data)

    def delete(self, request, building_id, office_id, pk):
        image = self.get_image(
            building_id,
            office_id,
            pk,
            request.user
        )

        image.delete()

        return Response(
            {'message': 'Office image deleted successfully'},
            status=status.HTTP_200_OK
        )


class AmenityListCreateView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):
        amenities = Amenity.objects.all().order_by('name')
        serializer = AmenitySerializer(amenities, many=True)
        return Response(serializer.data)

    def post(self, request):
        if not request.user.is_staff:
            return Response(
                {"detail": "Only admin can create amenities."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = AmenitySerializer(data=request.data)

        if serializer.is_valid():
            serializer.save()
            return Response(
                serializer.data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class BuildingAmenityView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRoleForWrite]

    def get_building(self, pk, user):
        return get_object_or_404(
            Building,
            id=pk,
            owner=user
        )

    def get(self, request, pk):
        building = self.get_building(pk, request.user)
        serializer = BuildingAmenitySerializer(building)
        return Response(serializer.data)

    def put(self, request, pk):
        building = self.get_building(pk, request.user)
        serializer = BuildingAmenitySerializer(
            building,
            data=request.data
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def patch(self, request, pk):
        building = self.get_building(pk, request.user)
        serializer = BuildingAmenitySerializer(
            building,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class OfficeAmenityView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRoleForWrite]

    def get_office(self, building_id, office_id, user):
        return get_object_or_404(
            OfficeSpace,
            id=office_id,
            building_id=building_id,
            building__owner=user
        )

    def get(self, request, building_id, office_id):
        office = self.get_office(building_id, office_id, request.user)
        serializer = OfficeAmenitySerializer(office)
        return Response(serializer.data)

    def put(self, request, building_id, office_id):
        office = self.get_office(building_id, office_id, request.user)
        serializer = OfficeAmenitySerializer(
            office,
            data=request.data
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def patch(self, request, building_id, office_id):
        office = self.get_office(building_id, office_id, request.user)
        serializer = OfficeAmenitySerializer(
            office,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class BuildingBrowseView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):
        buildings = Building.objects.all().order_by('-created_at')

        city = request.query_params.get('city')
        district = request.query_params.get('district')

        if city:
            buildings = buildings.filter(city__icontains=city)

        if district:
            buildings = buildings.filter(district__icontains=district)

        serializer = BuildingBrowseSerializer(buildings, many=True)
        return Response(serializer.data)


class BuildingBrowseDetailView(APIView):

    permission_classes = [AllowAny]

    def get(self, request, pk):
        building = get_object_or_404(Building, id=pk)
        serializer = BuildingBrowseDetailSerializer(building)
        return Response(serializer.data)




class OfficeBrowseView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        offices = OfficeSpace.objects.filter(
            status='available'
        ).select_related(
            'building'
        ).prefetch_related(
            'amenities',
            'images',
            'building__amenities',
            'building__images'
        )

        city = request.query_params.get('city')
        district = request.query_params.get('district')

        min_rent = request.query_params.get('min_rent')
        max_rent = request.query_params.get('max_rent')

        min_area = request.query_params.get('min_area')
        max_area = request.query_params.get('max_area')

        # Validate rent filters
        try:
            if min_rent is not None:
                min_rent = Decimal(min_rent)

                if not min_rent.is_finite() or min_rent < 0:
                    raise ValueError

            if max_rent is not None:
                max_rent = Decimal(max_rent)

                if not max_rent.is_finite() or max_rent < 0:
                    raise ValueError

        except (InvalidOperation, ValueError):
            return Response(
                {'error': 'Rent filters must contain valid non-negative numbers.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate area filters
        try:
            if min_area is not None:
                min_area = int(min_area)

                if min_area < 0:
                    raise ValueError

            if max_area is not None:
                max_area = int(max_area)

                if max_area < 0:
                    raise ValueError

        except ValueError:
            return Response(
                {'error': 'Area filters must contain valid non-negative integers.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check minimum and maximum values
        if (
            min_rent is not None
            and max_rent is not None
            and min_rent > max_rent
        ):
            return Response(
                {'error': 'Minimum rent cannot be greater than maximum rent.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if (
            min_area is not None
            and max_area is not None
            and min_area > max_area
        ):
            return Response(
                {'error': 'Minimum area cannot be greater than maximum area.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Apply filters
        if city:
            offices = offices.filter(
                building__city__icontains=city
            )

        if district:
            offices = offices.filter(
                building__district__icontains=district
            )

        if min_rent is not None:
            offices = offices.filter(
                monthly_rent__gte=min_rent
            )

        if max_rent is not None:
            offices = offices.filter(
                monthly_rent__lte=max_rent
            )

        if min_area is not None:
            offices = offices.filter(
                area_sqft__gte=min_area
            )

        if max_area is not None:
            offices = offices.filter(
                area_sqft__lte=max_area
            )

        offices = offices.order_by('-created_at')

        serializer = OfficeBrowseSerializer(
            offices,
            many=True,
            context={'request': request}
        )

        return Response(serializer.data)



class OfficeStatusUpdateView(APIView):

    permission_classes = [IsAuthenticated, IsOwnerRoleForWrite]

    def patch(self, request, building_id, office_id):

        office = get_object_or_404(
            OfficeSpace,
            id=office_id,
            building_id=building_id,
            building__owner=request.user
        )

        new_status = request.data.get('status')

        if new_status not in ['available', 'maintenance']:
            return Response(
                {
                    'error': 'Status must be either available or maintenance.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Do not change the status of an actively rented office.
        if office.status == 'rented':
            return Response(
                {
                    'error': 'Cannot change the status of a rented office.'
                },
                status=status.HTTP_409_CONFLICT
            )

        # Do not make an office available if it has an approved rental.
        if new_status == 'available':
            active_rental = Rental.objects.filter(
                office_space=office,
                status='approved'
            ).exists()

            if active_rental:
                return Response(
                    {
                        'error': 'This office has an active rental and cannot be made available.'
                    },
                    status=status.HTTP_409_CONFLICT
                )

        office.status = new_status
        office.save(update_fields=['status', 'updated_at'])

        return Response(
            {
                'message': 'Office status updated successfully.',
                'office_id': office.id,
                'status': office.status
            },
            status=status.HTTP_200_OK
        )


class OfficeBrowseDetailView(APIView):

    permission_classes = [AllowAny]

    def get(self, request, pk):
        office = get_object_or_404(OfficeSpace,id=pk,status='available')
        serializer = OfficeBrowseDetailSerializer(office)
        return Response(serializer.data)


class TenantRentedOfficeDetailView(APIView):

    permission_classes = [IsAuthenticated, IsTenantRole]

    def get(self, request, pk):

        rental = get_object_or_404(
            Rental.objects.select_related(
                'office_space',
                'office_space__building'
            ),
            tenant=request.user,
            office_space_id=pk,
            status='approved'
        )

        office = rental.office_space

        serializer = OfficeBrowseDetailSerializer(office)

        return Response(serializer.data, status=status.HTTP_200_OK)
