
from rest_framework import serializers
from django.utils import timezone

from .models import Payment
from rentals.serializers import RentalSerializer


class PaymentSerializer(serializers.ModelSerializer):

    rental_details = RentalSerializer(
        source='rental',
        read_only=True
    )

    class Meta:
        model = Payment

        fields = [
            'id',
            'rental',
            'rental_details',
            'payment_type',
            'amount',
            'due_date',
            'paid_date',
            'status',
            'payment_method',
            'transaction_id',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'rental',
            'created_at',
            'updated_at',
        ]

    def validate_amount(self, value):

        if value <= 0:
            raise serializers.ValidationError(
                'Payment amount must be greater than zero.'
            )

        return value

    def validate(self, data):

        today = timezone.localdate()

        rental = (
            self.context.get('rental')
            or (self.instance.rental if self.instance else None)
        )

        payment_type = data.get(
            'payment_type',
            self.instance.payment_type if self.instance else None
        )

        amount = data.get(
            'amount',
            self.instance.amount if self.instance else None
        )

        due_date = data.get(
            'due_date',
            self.instance.due_date if self.instance else None
        )

        status_value = data.get(
            'status',
            self.instance.status if self.instance else 'pending'
        )

        paid_date = data.get(
            'paid_date',
            self.instance.paid_date if self.instance else None
        )

        payment_method = data.get(
            'payment_method',
            self.instance.payment_method if self.instance else None
        )

        # Validate payment amount against rental

        if rental:

            if payment_type == 'rent' and amount != rental.monthly_rent:
                raise serializers.ValidationError({
                    'amount': (
                        'Rent payment amount must match '
                        'the rental monthly rent.'
                    )
                })

            if (
                payment_type == 'security_deposit'
                and amount != rental.security_deposit
            ):
                raise serializers.ValidationError({
                    'amount': (
                        'Security deposit amount must match '
                        'the rental security deposit.'
                    )
                })

        # Prevent duplicate security deposit payments
        # Prevent duplicate rent payments with the same due date

        if rental and payment_type and due_date:

            existing_payments = Payment.objects.filter(
                rental=rental,
                payment_type=payment_type
            )

            if self.instance:
                existing_payments = existing_payments.exclude(
                    id=self.instance.id
                )

            if payment_type == 'security_deposit':
                if existing_payments.exists():
                    raise serializers.ValidationError({
                        'payment_type': (
                            'A security deposit payment already exists '
                            'for this rental.'
                        )
                    })

            elif payment_type == 'rent':
                if existing_payments.filter(
                    due_date=due_date
                ).exists():
                    raise serializers.ValidationError({
                        'due_date': (
                            'A rent payment already exists '
                            'for this due date.'
                        )
                    })

        # Paid date validation

        if status_value == 'paid' and not paid_date:
            raise serializers.ValidationError({
                'paid_date': (
                    'Paid date is required when payment status is paid.'
                )
            })

        if status_value != 'paid' and paid_date:
            raise serializers.ValidationError({
                'paid_date': (
                    'Paid date is only allowed when payment status is paid.'
                )
            })

        # Payment method validation

        if status_value == 'paid' and not payment_method:
            raise serializers.ValidationError({
                'payment_method': (
                    'Payment method is required when payment status is paid.'
                )
            })

        # Paid date cannot be in the future

        if paid_date and paid_date > today:
            raise serializers.ValidationError({
                'paid_date': 'Paid date cannot be in the future.'
            })

        # Overdue validation

        if status_value == 'overdue' and due_date and due_date >= today:
            raise serializers.ValidationError({
                'status': (
                    'Payment cannot be overdue before its due date.'
                )
            })

        return data
