from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from buildings.models import OfficeSpace
from notifications.services import create_notification
from rentals.date_utils import rental_period_has_ended
from rentals.models import Rental


class Command(BaseCommand):
    help = 'Complete approved rentals whose rental period has ended.'

    def handle(self, *args, **options):
        counts = {
            'processed': 0,
            'completed': 0,
            'skipped': 0,
            'errors': 0,
        }
        rentals = Rental.objects.filter(
            status='approved'
        ).only(
            'id',
            'office_space_id',
            'start_date',
            'duration_months',
        ).order_by('id')

        for rental in rentals.iterator():
            counts['processed'] += 1

            if not rental_period_has_ended(rental, timezone.localdate()):
                counts['skipped'] += 1
                continue

            try:
                completed = self.complete_rental(
                    rental.id,
                    rental.office_space_id
                )
                if completed:
                    counts['completed'] += 1
                else:
                    counts['skipped'] += 1
            except Exception as error:
                counts['errors'] += 1
                self.stderr.write(
                    self.style.ERROR(
                        f'Failed to process rental {rental.id}: {error}'
                    )
                )

        summary = (
            'Rental expiration summary: '
            f"processed={counts['processed']} "
            f"completed={counts['completed']} "
            f"skipped={counts['skipped']} "
            f"errors={counts['errors']}"
        )
        self.stdout.write(self.style.SUCCESS(summary))

        if counts['errors']:
            raise CommandError(
                f"Rental expiration finished with {counts['errors']} error(s)."
            )

    @staticmethod
    def complete_rental(rental_id, office_id):

        with transaction.atomic():
            # Lock office before rental to match the rental approval workflow.
            office = OfficeSpace.objects.select_for_update().select_related(
                'building',
                'building__owner'
            ).filter(id=office_id).first()

            if not office:
                raise RuntimeError(f'Office {office_id} no longer exists.')

            rental = Rental.objects.select_for_update().filter(
                id=rental_id,
                status='approved'
            ).select_related('tenant').first()

            if not rental or rental.office_space_id != office.id:
                return False

            today = timezone.localdate()
            if not rental_period_has_ended(rental, today):
                return False

            # The conditional update is an additional transition guard on
            # databases such as SQLite where select_for_update is a no-op.
            updated = Rental.objects.filter(
                id=rental.id,
                status='approved'
            ).update(
                status='completed',
                updated_at=timezone.now()
            )

            if not updated:
                return False

            another_approved_rental = Rental.objects.filter(
                office_space_id=office.id,
                status='approved'
            ).exclude(id=rental.id).exists()

            # Do not overwrite maintenance or free an office reserved by
            # another approved rental.
            if office.status == 'rented' and not another_approved_rental:
                OfficeSpace.objects.filter(
                    id=office.id,
                    status='rented'
                ).update(
                    status='available',
                    updated_at=timezone.now()
                )

            owner = office.building.owner
            create_notification(
                recipient=rental.tenant,
                notification_type='rental',
                title='Rental Completed',
                message=(
                    f'Your rental period for Office '
                    f'{office.office_number} has ended. '
                    f'The rental is now completed.'
                )
            )
            create_notification(
                recipient=owner,
                notification_type='rental',
                title='Rental Completed',
                message=(
                    f'The rental period for Office '
                    f'{office.office_number} has ended.'
                )
            )

            return True
