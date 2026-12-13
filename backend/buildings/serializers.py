from rest_framework import serializers
from buildings.models import Building,OfficeSpace,BuildingImage,OfficeImage,Amenity


class BuildingImageSerializer(serializers.ModelSerializer):

    class Meta:
        model = BuildingImage
        fields = [
            'id',
            'building',
            'image',
            'caption',
            'created_at',
        ]

        read_only_fields = ['id', 'building', 'created_at']


class OfficeImageSerializer(serializers.ModelSerializer):

    class Meta:
        model = OfficeImage
        fields = [
            'id',
            'office_space',
            'image',
            'caption',
            'created_at',
        ]

        read_only_fields = ['id', 'office_space', 'created_at']




class BuildingSerializer(serializers.ModelSerializer):

    images = BuildingImageSerializer(many=True, read_only=True)

    class Meta:
        model = Building
        fields = [
            'id',
            'building_name',
            'address',
            'city',
            'district',
            'state',
            'pincode',
            'description',
            'images',
            'created_at',
            'updated_at',
        ]

        read_only_fields = ['id', 'created_at', 'updated_at']



class OfficeSpaceSerializer(serializers.ModelSerializer):

    images = OfficeImageSerializer(many=True, read_only=True)

    class Meta:
        model = OfficeSpace
        fields = [
            'id',
            'building',
            'office_number',
            'area_sqft',
            'monthly_rent',
            'security_deposit',
            'status',
            'description',
            'images',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'building',
            'status',
            'created_at',
            'updated_at'
        ]

    def validate_area_sqft(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Office area must be greater than zero."
            )
        return value

    def validate_monthly_rent(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Monthly rent must be greater than zero."
            )
        return value

    def validate_security_deposit(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Security deposit must be greater than zero."
            )
        return value


class AmenitySerializer(serializers.ModelSerializer):

    class Meta:
        model = Amenity
        fields = [
            'id',
            'name',
            'amenity_type',
            'description'
        ]


class BuildingAmenitySerializer(serializers.ModelSerializer):

    amenities = serializers.PrimaryKeyRelatedField(
        queryset=Amenity.objects.all(),
        many=True
    )

    class Meta:
        model = Building
        fields = [
            'id',
            'building_name',
            'amenities'
        ]

        read_only_fields = ['id', 'building_name']

    def validate_amenities(self, value):

        for amenity in value:
            if amenity.amenity_type not in ['building', 'both']:
                raise serializers.ValidationError(
                    f"{amenity.name} cannot be assigned to a building."
                )

        return value


class OfficeAmenitySerializer(serializers.ModelSerializer):

    amenities = serializers.PrimaryKeyRelatedField(
        queryset=Amenity.objects.all(),
        many=True
    )

    class Meta:
        model = OfficeSpace
        fields = [
            'id',
            'office_number',
            'amenities'
        ]

        read_only_fields = ['id', 'office_number']

    def validate_amenities(self, value):

        for amenity in value:
            if amenity.amenity_type not in ['office', 'both']:
                raise serializers.ValidationError(
                    f"{amenity.name} cannot be assigned to an office."
                )

        return value




class BuildingBrowseSerializer(serializers.ModelSerializer):

    amenities = serializers.StringRelatedField(many=True)
    images = BuildingImageSerializer(many=True, read_only=True)

    class Meta:
        model = Building
        fields = [
            'id',
            'building_name',
            'address',
            'city',
            'district',
            'state',
            'pincode',
            'description',
            'amenities',
            'images',
        ]




class OfficeBrowseSerializer(serializers.ModelSerializer):

    amenities = serializers.StringRelatedField(many=True)
    images = OfficeImageSerializer(many=True, read_only=True)
    building = BuildingBrowseSerializer(read_only=True)

    class Meta:
        model = OfficeSpace
        fields = [
            'id',
            'building',
            'office_number',
            'area_sqft',
            'monthly_rent',
            'security_deposit',
            'status',
            'description',
            'amenities',
            'images',
        ]



class BuildingBrowseDetailSerializer(serializers.ModelSerializer):

    amenities = serializers.StringRelatedField(many=True)
    images = BuildingImageSerializer(many=True, read_only=True)
    office_spaces = serializers.SerializerMethodField()

    class Meta:
        model = Building
        fields = [
            'id',
            'building_name',
            'address',
            'city',
            'district',
            'state',
            'pincode',
            'description',
            'amenities',
            'images',
            'office_spaces',
        ]

    def get_office_spaces(self, obj):
        offices = obj.office_spaces.filter(
            status='available'
        ).order_by('-created_at')

        return OfficeBrowseSerializer(
            offices,
            many=True,
            context=self.context
        ).data



class OfficeBrowseDetailSerializer(serializers.ModelSerializer):

    amenities = serializers.StringRelatedField(many=True)
    images = OfficeImageSerializer(many=True, read_only=True)
    building = BuildingBrowseSerializer(read_only=True)

    class Meta:
        model = OfficeSpace
        fields = [
            'id',
            'building',
            'office_number',
            'area_sqft',
            'monthly_rent',
            'security_deposit',
            'status',
            'description',
            'amenities',
            'images',
        ]