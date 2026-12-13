
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework import status

from django.db import IntegrityError, transaction
from django.db.models import Q
from django.utils import timezone

from .models import Review
from .serializers import ReviewSerializer, GuestReviewSerializer
from .permissions import IsTenantRole
from rentals.models import Rental
from rentals.date_utils import (
    rental_period_has_started,
    rental_period_is_current,
)
from notifications.services import create_notification


class ReviewCreateView(APIView):

    permission_classes = [IsAuthenticated, IsTenantRole]

    def post(self, request):

        try:
            with transaction.atomic():
                return self.create_review(request)
        except IntegrityError:
            return Response(
                {'error': 'You have already reviewed this.'},
                status=status.HTTP_400_BAD_REQUEST
            )

    def create_review(self, request):

        serializer = ReviewSerializer(data=request.data)

        if serializer.is_valid():

            building = serializer.validated_data.get('building')
            office_space = serializer.validated_data.get('office_space')

            # Only tenants who have rented the property can review it.
            # Approved and completed rentals are eligible.

            eligible_rentals = Rental.objects.select_for_update().filter(
                tenant=request.user,
                status__in=['approved', 'completed']
            )

            if office_space:
                eligible_rentals = eligible_rentals.filter(
                    office_space=office_space
                )

            if building:
                eligible_rentals = eligible_rentals.filter(
                    office_space__building=building
                )

            today = timezone.localdate()
            eligible_rental_list = list(eligible_rentals)
            is_eligible = any(
                rental_period_has_started(rental, today)
                and (
                    rental.status == 'completed'
                    or rental_period_is_current(rental, today)
                )
                for rental in eligible_rental_list
            )

            if not is_eligible:
                return Response(
                    {
                        'error': (
                            'You can only review a building or office '
                            'you have rented.'
                        )
                    },
                    status=status.HTTP_403_FORBIDDEN
                )

            # Prevent duplicate reviews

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

            review = serializer.save(
                reviewer=request.user
            )

            owner = (
                building.owner
                if building
                else office_space.building.owner
            )
            property_name = (
                building.building_name
                if building
                else f'{office_space.building.building_name}, '
                     f'Office {office_space.office_number}'
            )
            reviewer_name = (
                f'{request.user.first_name} {request.user.last_name}'.strip()
                or request.user.username
            )

            create_notification(
                recipient=owner,
                notification_type='review',
                title='New review received',
                message=(
                    f'{reviewer_name} submitted a review for '
                    f'{property_name}.'
                )
            )

            return Response(
                ReviewSerializer(review).data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class ReviewListView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        reviews = Review.objects.select_related(
            'reviewer',
            'building',
            'office_space',
            'office_space__building'
        )

        # Owners can only see reviews of their own properties.

        if (
            request.user.is_authenticated
            and getattr(request.user, 'role', None) == 'owner'
        ):

            reviews = reviews.filter(
                Q(building__owner=request.user) |
                Q(office_space__building__owner=request.user)
            )

        elif (
            request.user.is_authenticated
            and getattr(request.user, 'role', None) == 'tenant'
        ):
            reviews = reviews.filter(reviewer=request.user)

        # Filter by building

        building_id = request.query_params.get('building')

        if building_id:
            reviews = reviews.filter(
                building_id=building_id
            )

        # Filter by office

        office_id = request.query_params.get('office')

        if office_id:
            reviews = reviews.filter(
                office_space_id=office_id
            )

        # Filter by review type

        review_type = request.query_params.get('type')

        if review_type == 'building':

            reviews = reviews.filter(
                building__isnull=False
            )

        elif review_type == 'office':

            reviews = reviews.filter(
                office_space__isnull=False
            )

        reviews = reviews.order_by('-created_at').distinct()

        # Guest users receive limited review information.

        if not request.user.is_authenticated:

            serializer = GuestReviewSerializer(
                reviews,
                many=True
            )

        else:

            serializer = ReviewSerializer(
                reviews,
                many=True
            )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


class ReviewDetailView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, review_id):

        reviews = Review.objects.select_related(
            'reviewer',
            'building',
            'office_space',
            'office_space__building'
        )

        if getattr(request.user, 'role', None) == 'tenant':
            reviews = reviews.filter(reviewer=request.user)
        elif getattr(request.user, 'role', None) == 'owner':
            reviews = reviews.filter(
                Q(building__owner=request.user) |
                Q(office_space__building__owner=request.user)
            )
        else:
            return Response(
                {'error': 'Review not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        review = reviews.filter(id=review_id).first()

        if not review:
            return Response(
                {'error': 'Review not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response(
            ReviewSerializer(review).data,
            status=status.HTTP_200_OK
        )


class ReviewUpdateView(APIView):

    permission_classes = [IsAuthenticated, IsTenantRole]

    def patch(self, request, review_id):

        try:
            with transaction.atomic():
                return self.update_review(request, review_id)
        except IntegrityError:
            return Response(
                {'error': 'You have already reviewed this.'},
                status=status.HTTP_400_BAD_REQUEST
            )

    def update_review(self, request, review_id):

        review = Review.objects.filter(
            id=review_id,
            reviewer=request.user
        ).select_for_update().first()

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

            building = serializer.validated_data.get(
                'building',
                review.building
            )

            office_space = serializer.validated_data.get(
                'office_space',
                review.office_space
            )

            # Check whether the tenant is eligible to review
            # the selected building or office.

            eligible_rentals = Rental.objects.select_for_update().filter(
                tenant=request.user,
                status__in=['approved', 'completed']
            )

            if office_space:
                eligible_rentals = eligible_rentals.filter(
                    office_space=office_space
                )

            if building:
                eligible_rentals = eligible_rentals.filter(
                    office_space__building=building
                )

            today = timezone.localdate()
            eligible_rental_list = list(eligible_rentals)
            is_eligible = any(
                rental_period_has_started(rental, today)
                and (
                    rental.status == 'completed'
                    or rental_period_is_current(rental, today)
                )
                for rental in eligible_rental_list
            )

            if not is_eligible:
                return Response(
                    {
                        'error': (
                            'You can only review a building or office '
                            'you have rented.'
                        )
                    },
                    status=status.HTTP_403_FORBIDDEN
                )

            # Prevent duplicate reviews when changing the target.

            existing_review = Review.objects.filter(
                reviewer=request.user,
                building=building,
                office_space=office_space
            ).exclude(
                id=review.id
            ).exists()

            if existing_review:
                return Response(
                    {'error': 'You have already reviewed this.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            updated_review = serializer.save()

            return Response(
                ReviewSerializer(updated_review).data,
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
