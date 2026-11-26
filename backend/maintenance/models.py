from django.db import models
from accounts.models import User
from buildings.models import OfficeSpace


class MaintenanceRequest(models.Model):

    CATEGORY_CHOICES = [
        ('plumbing', 'Plumbing'),
        ('electrical', 'Electrical'),
        ('ac_hvac', 'AC / HVAC'),
        ('furniture', 'Furniture'),
        ('cleaning', 'Cleaning'),
        ('internet', 'Internet'),
        ('other', 'Other'),
    ]

    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    ]

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('rejected', 'Rejected'),
        ('cancelled', 'Cancelled'),
    ]

    tenant = models.ForeignKey(User,on_delete=models.CASCADE,related_name='maintenance_requests')
    office_space = models.ForeignKey(OfficeSpace,on_delete=models.CASCADE,related_name='maintenance_requests')
    title = models.CharField(max_length=200)
    description = models.TextField()
    category = models.CharField(max_length=20,choices=CATEGORY_CHOICES)
    priority = models.CharField(max_length=10,choices=PRIORITY_CHOICES,default='medium')
    status = models.CharField(max_length=15,choices=STATUS_CHOICES,default='pending')
    image = models.ImageField(upload_to='maintenance/',blank=True,null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.title} - {self.status}"