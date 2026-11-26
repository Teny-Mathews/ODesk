
from django.db import models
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

    def __str__(self):
        return f"{self.reviewer.username} - {self.rating} stars"
