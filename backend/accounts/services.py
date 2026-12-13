from django.core.mail import send_mail
from django.conf import settings


def send_welcome_email(user):
    subject = "Welcome to ODesk!"

    message = f"""
Hi {user.first_name},

Welcome to ODesk!

Your account has been successfully created. We're happy to have you join our platform.

You can now explore workspaces and manage your rentals through ODesk.

Thank you for joining us!

Regards,
The ODesk Team
"""

    send_mail(
        subject,
        message,
        settings.DEFAULT_FROM_EMAIL,
        [user.email],
        fail_silently=False,
    )


def send_password_reset_email(user, reset_url):
    subject = 'Reset your ODesk password'

    message = f"""Hi {user.first_name or user.username},

We received a request to reset your ODesk password.

Use the link below to choose a new password:
{reset_url}

If you did not request a password reset, you can ignore this email.
"""

    send_mail(
        subject,
        message,
        settings.DEFAULT_FROM_EMAIL,
        [user.email],
        fail_silently=False,
    )
