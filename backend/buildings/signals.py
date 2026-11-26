from django.db.models.signals import pre_delete
from django.dispatch import receiver

from .models import BuildingImage, OfficeImage


@receiver(pre_delete, sender=BuildingImage)
def delete_building_image_file(sender, instance, **kwargs):
    if instance.image:
        instance.image.delete(save=False)


@receiver(pre_delete, sender=OfficeImage)
def delete_office_image_file(sender, instance, **kwargs):
    if instance.image:
        instance.image.delete(save=False)
        