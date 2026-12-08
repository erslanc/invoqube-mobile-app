from django.core.cache import cache
from ninja import Router
from django.db.models import Sum, Count, F
from django.db.models.functions import TruncMonth
from billing.models import Invoice
from .schemas import InvoiceAnalyticsOut
from backend.auth import JWTAuth
from .cache import ANALYTICS_CACHE_TTL, analytics_cache_key

analytics_router = Router(auth=JWTAuth())


@analytics_router.get("/", response=InvoiceAnalyticsOut)
def invoice_analytics(request):
    key = analytics_cache_key(request.auth.pk)
    data = cache.get(key)
    if data is None:
        data = compute_analytics(request.auth)
        cache.set(key, data, ANALYTICS_CACHE_TTL)
    return data


def compute_analytics(user):
    qs = Invoice.objects.filter(created_by=user).prefetch_related("items")

    # --- Status counts ---
    status_counts = {
        "draft": qs.filter(status="draft").count(),
        "sent": qs.filter(status="sent").count(),
        "paid": qs.filter(status="paid").count(),
        "overdue": qs.filter(status="overdue").count(),
        "total": qs.count(),
    }

    paid_invoices = qs.filter(status="paid")
    overdue_invoices = qs.filter(status="overdue")
    pending_invoices = qs.filter(status__in=["sent", "overdue"])

    paid_revenue = sum(i.total_amount for i in paid_invoices)
    overdue_revenue = sum(i.total_amount for i in overdue_invoices)
    pending_revenue = sum(i.total_amount for i in pending_invoices)
    total_revenue = paid_revenue + pending_revenue

    monthly_qs = (
        paid_invoices
        .annotate(month=TruncMonth("issue_date"))
        .values("month")
        .annotate(revenue=Sum(F("items__quantity") * F("items__unit_price")))
        .order_by("month")
    )

    revenue_by_month = [
        {
            "month": m["month"].strftime("%b %Y"),
            "revenue": float(m["revenue"] or 0),
        }
        for m in monthly_qs
    ]

    top_clients_qs = (
        paid_invoices
        .values("client_name")
        .annotate(revenue=Sum(F("items__quantity") * F("items__unit_price")))
        .order_by("-revenue")[:5]
    )

    top_clients = [
        {
            "client_name": c["client_name"],
            "revenue": float(c["revenue"] or 0),
        }
        for c in top_clients_qs
    ]

    return {
        "total_revenue": float(total_revenue),
        "paid_revenue": float(paid_revenue),
        "overdue_revenue": float(overdue_revenue),
        "pending_revenue": float(pending_revenue),
        "status_counts": status_counts,
        "revenue_by_month": revenue_by_month,
        "top_clients": top_clients,
    }
