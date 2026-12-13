from django.db import models
from accounts.models import User


class Notification(models.Model):

    NOTIFICATION_TYPE_CHOICES = (
        ('rental', 'Rental'),
        ('payment', 'Payment'),
        ('maintenance', 'Maintenance'),
        ('review', 'Review'),
        ('system', 'System'),
    )

    recipient = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='notifications'
    )

    notification_type = models.CharField(
        max_length=20,
        choices=NOTIFICATION_TYPE_CHOICES
    )

    title = models.CharField(max_length=150)

    message = models.TextField()

    is_read = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.recipient.username} - {self.title}"
