
from rest_framework import serializers
from .models import Review


class ReviewSerializer(serializers.ModelSerializer):

    building_name = serializers.SerializerMethodField()
    office_number = serializers.SerializerMethodField()
    reviewer_name = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = [
            'id',
            'reviewer',
            'reviewer_name',
            'building',
            'building_name',
            'office_space',
            'office_number',
            'rating',
            'comment',
            'created_at',
            'updated_at'
        ]

        read_only_fields = [
            'reviewer',
            'reviewer_name',
            'building_name',
            'office_number',
            'created_at',
            'updated_at'
        ]

    def get_building_name(self, obj):

        if obj.building:
            return obj.building.building_name

        if obj.office_space:
            return obj.office_space.building.building_name

        return None

    def get_office_number(self, obj):

        if obj.office_space:
            return obj.office_space.office_number

        return None

    def get_reviewer_name(self, obj):

        if obj.reviewer.first_name or obj.reviewer.last_name:
            return f'{obj.reviewer.first_name} {obj.reviewer.last_name}'.strip()

        return obj.reviewer.username

    def validate_rating(self, value):

        if value < 1 or value > 5:
            raise serializers.ValidationError(
                'Rating must be between 1 and 5.'
            )

        return value

    def validate(self, data):

        building = data.get(
            'building',
            getattr(self.instance, 'building', None)
        )

        office_space = data.get(
            'office_space',
            getattr(self.instance, 'office_space', None)
        )

        if building and office_space:
            raise serializers.ValidationError(
                'Review can be for a building or office, not both.'
            )

        if not building and not office_space:
            raise serializers.ValidationError(
                'You must select a building or an office to review.'
            )

        return data


class GuestReviewSerializer(serializers.ModelSerializer):

    building_name = serializers.SerializerMethodField()
    office_name = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = [
            'building_name',
            'office_name',
            'rating'
        ]

    def get_building_name(self, obj):

        if obj.building:
            return obj.building.building_name

        if obj.office_space:
            return obj.office_space.building.building_name

        return None

    def get_office_name(self, obj):

        if obj.office_space:
            return obj.office_space.office_number

        return None
