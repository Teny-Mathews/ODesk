from django.db import models
from django.db.models import Q
from rentals.models import Rental


class Payment(models.Model):

    PAYMENT_TYPE_CHOICES = [
        ('rent', 'Rent'),
        ('security_deposit', 'Security Deposit'),
    ]

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('paid', 'Paid'),
        ('overdue', 'Overdue'),
    ]

    PAYMENT_METHOD_CHOICES = [
        ('upi', 'UPI'),
        ('cash', 'Cash'),
        ('bank_transfer', 'Bank Transfer'),
        ('card', 'Card'),
    ]

    rental = models.ForeignKey(Rental, on_delete=models.PROTECT, related_name='payments')
    payment_type = models.CharField(max_length=20,choices=PAYMENT_TYPE_CHOICES)
    amount = models.DecimalField(max_digits=10,decimal_places=2)
    due_date = models.DateField()
    paid_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=20,choices=STATUS_CHOICES,default='pending')
    payment_method = models.CharField(max_length=20,choices=PAYMENT_METHOD_CHOICES,null=True,blank=True)
    transaction_id = models.CharField(max_length=100,null=True,blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['rental'],
                condition=Q(payment_type='security_deposit'),
                name='pay_one_deposit_rental_uniq'
            ),
            models.UniqueConstraint(
                fields=['rental', 'due_date'],
                condition=Q(payment_type='rent'),
                name='pay_rent_rental_due_uniq'
            )
        ]

    def __str__(self):
        return f"{self.rental} - {self.payment_type} - {self.amount}"
