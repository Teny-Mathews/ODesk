
from django.db import models
from django.db.models import Q
from accounts.models import User
from buildings.models import Building, OfficeSpace


class Review(models.Model):

    reviewer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviews')
    building = models.ForeignKey(Building, on_delete=models.CASCADE, null=True, blank=True, related_name='reviews')
    office_space = models.ForeignKey(OfficeSpace, on_delete=models.CASCADE, null=True, blank=True, related_name='reviews')

    rating = models.PositiveSmallIntegerField()
    comment = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['reviewer', 'building'],
                condition=Q(office_space__isnull=True),
                name='review_tenant_building_uniq'
            ),
            models.UniqueConstraint(
                fields=['reviewer', 'office_space'],
                condition=Q(building__isnull=True),
                name='review_tenant_office_uniq'
            )
        ]

    def __str__(self):
        return f"{self.reviewer.username} - {self.rating} stars"
