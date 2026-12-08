from typing import List

from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.db import transaction
from django.urls import reverse
from django.utils import timezone
from ninja import Router
from ninja.errors import HttpError

from billing.models import Invoice, InvoiceItem, InvoicePDFToken
from billing.schemas import (
    InvoiceIn, InvoiceOut, InvoiceUpdate,
    InvoiceItemOut, InvoiceStatusUpdateOut
)
from billing.services import render_invoice_pdf, create_pdf_token

router = Router()


def get_user_invoice(request, invoice_id, queryset=Invoice.objects):
    """Returns the invoice only if it belongs to the authenticated user, else 404"""
    return get_object_or_404(queryset, id=invoice_id, created_by=request.auth)


@router.get("/", response=List[InvoiceOut])
def list_invoices(request):
    return Invoice.objects.prefetch_related("items").filter(created_by=request.auth)


@router.get("/{invoice_id}", response=InvoiceOut)
def get_invoice(request, invoice_id: int):
    return get_user_invoice(request, invoice_id, Invoice.objects.prefetch_related("items"))


@router.post("/new/", response=InvoiceOut)
@transaction.atomic
def create_invoice(request, data: InvoiceIn):
    # Omitted (None) fields are left out so the model defaults apply (dates, status)
    fields = data.dict(exclude={"items"}, exclude_none=True)
    invoice = Invoice.objects.create(**fields, created_by=request.auth)

    for item in data.items:
        InvoiceItem.objects.create(invoice=invoice, **item.dict())

    return invoice


@router.put("/{invoice_id}", response=InvoiceOut)
@transaction.atomic
def update_invoice(request, invoice_id: int, data: InvoiceUpdate):
    invoice = get_user_invoice(request, invoice_id)

    if not invoice.can_edit():
        raise HttpError(400, "Only draft invoices can be edited")

    # null means "not changed": none of these fields can be cleared
    for field, value in data.dict(exclude={"items"}, exclude_none=True).items():
        setattr(invoice, field, value)

    invoice.save()

    if data.items is not None:
        invoice.items.all().delete()
        for item in data.items:
            InvoiceItem.objects.create(invoice=invoice, **item.dict())

    return invoice


@router.delete("/{invoice_id}")
def delete_invoice(request, invoice_id: int):
    invoice = get_user_invoice(request, invoice_id)

    if invoice.status != "draft":
        raise HttpError(400, "Only draft invoices can be deleted")

    invoice.delete()
    return {"success": True}



@router.get("/{invoice_id}/items", response=List[InvoiceItemOut])
def list_invoice_items(request, invoice_id: int):
    invoice = get_user_invoice(request, invoice_id)
    return invoice.items.all()



@router.post("/{invoice_id}/mark-paid", response=InvoiceStatusUpdateOut)
def mark_invoice_as_paid(request, invoice_id: int):
    invoice = get_user_invoice(request, invoice_id)

    if invoice.status == "paid":
        raise HttpError(400, "Invoice is already marked as paid")

    if invoice.status == "cancelled":
        raise HttpError(400, "Cancelled invoices cannot be marked as paid")

    invoice.status = "paid"
    invoice.updated_at = timezone.now()
    invoice.save(update_fields=["status", "updated_at"])

    return {
        "id": invoice.id,
        "invoice_number": invoice.invoice_number,
        "status": invoice.status,
        "updated_at": invoice.updated_at.isoformat() if invoice.updated_at else None,
    }

@router.get("/{invoice_id}/pdf/download", auth=None, url_name="invoice-pdf-download")
def download_invoice_pdf(request, invoice_id: int, token: str):
    token_obj = get_object_or_404(
        InvoicePDFToken,
        token=token,
        invoice_id=invoice_id,
    )

    if not token_obj.is_valid():
        raise HttpError(403, "Token expired or used")

    # mark as used
    token_obj.used_at = timezone.now()
    token_obj.save(update_fields=["used_at"])

    pdf_bytes = render_invoice_pdf(invoice_id)

    response = HttpResponse(pdf_bytes, content_type="application/pdf")
    response["Content-Disposition"] = "inline; filename=invoice.pdf"
    return response

@router.get("/{invoice_id}/pdf-link", response=dict)
def get_invoice_pdf_link(request, invoice_id: int):
    invoice = get_user_invoice(request, invoice_id)
    token = create_pdf_token(invoice)

    url = request.build_absolute_uri(
        reverse("api-1.0.0:invoice-pdf-download", args=[invoice.id])
    )

    return {
        "url": f"{url}?token={token.token}"
    }