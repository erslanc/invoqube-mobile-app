from datetime import timedelta

from django.template.loader import render_to_string
from django.utils import timezone
from weasyprint import HTML

from billing.models import InvoicePDFToken, Invoice


def render_invoice_pdf(invoice_id):
    invoice = Invoice.objects.get(pk=invoice_id)
    html_string = render_to_string(
        "invoice_pdf.html",
        {"invoice": invoice},
    )

    pdf_file = HTML(string=html_string).write_pdf()
    return pdf_file

def create_pdf_token(invoice, ttl_seconds=60):
    return InvoicePDFToken.objects.create(
        invoice=invoice,
        expires_at=timezone.now() + timedelta(seconds=ttl_seconds)
    )