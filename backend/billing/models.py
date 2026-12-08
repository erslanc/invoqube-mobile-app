import uuid

from django.db import models, transaction
from django.db.models import Max
from django.utils import timezone
from django.conf import settings
from datetime import timedelta



def get_default_issue_date():
    """Returns today's date"""
    return timezone.now().date()


def get_default_due_date():
    """Returns date 7 days from now"""
    return (timezone.now() + timedelta(days=7)).date()

def generate_invoice_number(prefix: str = "INV") -> str:
    """
    Generates a unique, sequential invoice number.

    Format: INV-2026-0001
    """
    year = timezone.now().year
    year_prefix = f"{prefix}-{year}-"

    with transaction.atomic():
        last_number = (
            Invoice.objects
            .filter(invoice_number__startswith=year_prefix)
            .aggregate(max_num=Max("invoice_number"))
            ["max_num"]
        )

        if last_number:
            last_seq = int(last_number.split("-")[-1])
            next_seq = last_seq + 1
        else:
            next_seq = 1

        return f"{year_prefix}{next_seq:04d}"

class Invoice(models.Model):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('sent', 'Sent'),
        ('paid', 'Paid'),
        ('overdue', 'Overdue'),
        ('cancelled', 'Cancelled'),
    ]

    invoice_number = models.CharField(
        max_length=50,
        unique=True,
        editable=False,
        default=generate_invoice_number
    )
    issue_date = models.DateField(default=get_default_issue_date)
    due_date = models.DateField(default=get_default_due_date)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="draft")

    client_name = models.CharField(max_length=50, null=False, blank=False, default='')
    client_email = models.EmailField(default='placeholder@example.com')
    client_address = models.CharField(max_length=50, null=False, blank=False, default='')

    # Additional fields with null=True for backwards compatibility
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_invoices')
    created_at = models.DateTimeField(auto_now_add=True, null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True, null=True, blank=True)

    def __str__(self):
        return f"Invoice {self.invoice_number}"

    @property
    def invoice_items(self):
        return self.items.all()

    @property
    def total_amount(self):
        return sum(item.total for item in self.items.all())
    
    def can_edit(self):
        """Only draft invoices can be edited"""
        return self.status == 'draft'


class InvoiceItem(models.Model):
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name="items")
    description = models.CharField(max_length=255)
    quantity = models.PositiveIntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)

    @property
    def total(self):
        return self.quantity * self.unit_price


def get_default_dict():
    """Returns empty dict for JSONField defaults"""
    return {}


class InvoiceAuditLog(models.Model):
    """Tracks all changes made to invoices"""
    ACTION_CHOICES = [
        ('created', 'Created'),
        ('updated', 'Updated'),
        ('status_changed', 'Status Changed'),
        ('item_added', 'Item Added'),
        ('item_removed', 'Item Removed'),
        ('item_updated', 'Item Updated'),
    ]
    
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='audit_logs')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    action = models.CharField(max_length=20, choices=ACTION_CHOICES)
    timestamp = models.DateTimeField(auto_now_add=True)
    
    # Store changes as JSON
    changes = models.JSONField(default=get_default_dict, blank=True)
    old_values = models.JSONField(default=get_default_dict, blank=True)
    new_values = models.JSONField(default=get_default_dict, blank=True)
    
    # Optional description
    description = models.TextField(blank=True)
    
    class Meta:
        ordering = ['-timestamp']
    
    def __str__(self):
        return f"{self.action} on {self.invoice.invoice_number} by {self.user} at {self.timestamp}"


class InvoicePDFToken(models.Model):
    token = models.UUIDField(default=uuid.uuid4, unique=True)
    invoice = models.ForeignKey("Invoice", on_delete=models.CASCADE)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)

    def is_valid(self):
        return (
            self.used_at is None
            and self.expires_at > timezone.now()
        )


class Payment(models.Model):
    invoice = models.ForeignKey(Invoice, on_delete=models.PROTECT, related_name="payments")
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    paid_at = models.DateTimeField(default=timezone.now)
    reference = models.CharField(max_length=100, blank=True, null=True)

    def __str__(self):
        return f"Payment {self.amount} for {self.invoice.invoice_number}"

