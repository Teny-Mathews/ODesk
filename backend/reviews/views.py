
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Review
from .serializers import ReviewSerializer
from .permissions import IsTenantRole
from rentals.models import Rental


class ReviewCreateView(APIView):

    permission_classes = [IsAuthenticated, IsTenantRole]

    def post(self, request):

        serializer = ReviewSerializer(data=request.data)

        if serializer.is_valid():

            building = serializer.validated_data.get('building')
            office_space = serializer.validated_data.get('office_space')

            rentals = Rental.objects.filter(
                tenant=request.user,
                status='approved'
            )

            if office_space:
                rentals = rentals.filter(office_space=office_space)

            if building:
                rentals = rentals.filter(office_space__building=building)

            if not rentals.exists():
                return Response(
                    {'error': 'You can only review a building or office you have rented.'},
                    status=status.HTTP_403_FORBIDDEN
                )

            existing_review = Review.objects.filter(
                reviewer=request.user,
                building=building,
                office_space=office_space
            ).exists()

            if existing_review:
                return Response(
                    {'error': 'You have already reviewed this.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            serializer.save(reviewer=request.user)

            return Response(
                serializer.data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


    
class ReviewListView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        reviews = Review.objects.all()

        building_id = request.query_params.get('building')
        office_id = request.query_params.get('office')

        if building_id:
            reviews = reviews.filter(building_id=building_id)

        if office_id:
            reviews = reviews.filter(office_space_id=office_id)

        serializer = ReviewSerializer(reviews, many=True)

        return Response(serializer.data, status=status.HTTP_200_OK)
    

class ReviewUpdateView(APIView):

    permission_classes = [IsAuthenticated, IsTenantRole]

    def patch(self, request, review_id):

        review = Review.objects.filter(
            id=review_id,
            reviewer=request.user
        ).first()

        if not review:
            return Response(
                {'error': 'Review not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = ReviewSerializer(
            review,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()

            return Response(
                serializer.data,
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class ReviewDeleteView(APIView):

    permission_classes = [IsAuthenticated, IsTenantRole]

    def delete(self, request, review_id):

        review = Review.objects.filter(
            id=review_id,
            reviewer=request.user
        ).first()

        if not review:
            return Response(
                {'error': 'Review not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        review.delete()

        return Response(
            {'message': 'Review deleted successfully.'},
            status=status.HTTP_200_OK
        )