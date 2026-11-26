from rest_framework.permissions import BasePermission


class IsTenantRole(BasePermission):

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role == 'tenant'
        )


class IsOwnerRole(BasePermission):

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role == 'owner'
        )