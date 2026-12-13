from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('notifications', '0001_initial'),
    ]

    operations = [
        migrations.AlterField(
            model_name='notification',
            name='notification_type',
            field=models.CharField(
                choices=[
                    ('rental', 'Rental'),
                    ('payment', 'Payment'),
                    ('maintenance', 'Maintenance'),
                    ('review', 'Review'),
                    ('system', 'System'),
                ],
                max_length=20,
            ),
        ),
    ]
