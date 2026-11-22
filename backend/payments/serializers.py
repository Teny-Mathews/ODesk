from datetime import date

from rest_framework import serializers
from .models import Payment


class PaymentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Payment
        fields = '__all__'
        read_only_fields = ['rental', 'created_at', 'updated_at']

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Payment amount must be greater than zero.")

        return value

    def validate(self, data):
        status_value = data.get('status', 'pending')
        paid_date = data.get('paid_date')
        due_date = data.get('due_date')

        rental = self.context.get('rental')

        if rental:
            payment_type = data.get('payment_type')
            amount = data.get('amount')

            if payment_type == 'rent' and amount != rental.monthly_rent:
                raise serializers.ValidationError({
                    'amount': 'Rent payment amount must match the rental monthly rent.'})

            if payment_type == 'security_deposit' and amount != rental.security_deposit:
                raise serializers.ValidationError({
                    'amount': 'Security deposit amount must match the rental security deposit.'})

        if status_value == 'paid' and not paid_date:
            raise serializers.ValidationError({
                'paid_date': 'Paid date is required when payment status is paid.'})

        if status_value != 'paid' and paid_date:
            raise serializers.ValidationError({
                'paid_date': 'Paid date is only allowed when payment status is paid.'})

        if status_value == 'paid' and not data.get('payment_method'):
            raise serializers.ValidationError({
                'payment_method': 'Payment method is required when payment status is paid.'})

        if paid_date and paid_date > date.today():
            raise serializers.ValidationError({
                'paid_date': 'Paid date cannot be in the future.'})

        if status_value == 'overdue' and due_date and due_date >= date.today():
            raise serializers.ValidationError({
                'status': 'Payment cannot be overdue before its due date.'})

        return data