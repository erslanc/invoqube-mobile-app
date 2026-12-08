from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from billing.analytics.cache import invalidate_analytics
from billing.models import Invoice, InvoiceItem


@receiver([post_save, post_delete], sender=Invoice)
def invoice_changed(sender, instance, **kwargs):
    invalidate_analytics(instance.created_by_id)


@receiver([post_save, post_delete], sender=InvoiceItem)
def invoice_item_changed(sender, instance, **kwargs):
    # Query by id: on cascade delete the parent invoice may already be gone
    owner_id = (
        Invoice.objects.filter(pk=instance.invoice_id)
        .values_list("created_by_id", flat=True)
        .first()
    )
    invalidate_analytics(owner_id)
