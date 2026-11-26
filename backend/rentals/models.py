from django.db import models
from accounts.models import User
from buildings.models import OfficeSpace


class Rental(models.Model):

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('cancelled', 'Cancelled'),
    ]
    tenant = models.ForeignKey(User, on_delete=models.PROTECT, related_name='rentals')
    office_space = models.ForeignKey(OfficeSpace, on_delete=models.PROTECT, related_name='rentals')
    start_date = models.DateField()
    duration_months = models.PositiveIntegerField()
    monthly_rent = models.DecimalField(max_digits=10, decimal_places=2)
    security_deposit = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(max_length=20,choices=STATUS_CHOICES,default='pending')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.tenant.username} - {self.office_space.office_number}"