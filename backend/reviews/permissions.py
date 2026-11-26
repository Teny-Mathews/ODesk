from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsTenantRole(BasePermission):

    def has_permission(self, request, view):

        return (
            request.user.is_authenticated
            and request.user.role == 'tenant'
        )


class IsReviewOwner(BasePermission):

    def has_object_permission(self, request, view, obj):

        return obj.reviewer == request.user