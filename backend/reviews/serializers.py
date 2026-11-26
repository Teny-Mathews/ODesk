from rest_framework import serializers
from .models import Review


class ReviewSerializer(serializers.ModelSerializer):

    class Meta:
        model = Review
        fields = [
            'id',
            'reviewer',
            'building',
            'office_space',
            'rating',
            'comment',
            'created_at',
            'updated_at'
        ]

        read_only_fields = ['reviewer', 'created_at', 'updated_at']

    def validate_rating(self, value):

        if value < 1 or value > 5:
            raise serializers.ValidationError("Rating must be between 1 and 5.")

        return value

    def validate(self, data):

        building = data.get(
            'building',
            self.instance.building if self.instance else None
        )

        office_space = data.get(
            'office_space',
            self.instance.office_space if self.instance else None
        )

        if building and office_space:
            raise serializers.ValidationError(
                "Review must be for a building or an office, not both."
            )

        if not building and not office_space:
            raise serializers.ValidationError(
                "You must select either a building or an office to review."
            )

        return data