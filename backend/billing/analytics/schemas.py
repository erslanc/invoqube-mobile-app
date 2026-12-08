from ninja import Schema
from typing import Dict, List


class MonthlyRevenueOut(Schema):
    month: str
    revenue: float


class TopClientOut(Schema):
    client_name: str
    revenue: float


class InvoiceStatusStats(Schema):
    draft: int
    sent: int
    paid: int
    overdue: int
    total: int


class InvoiceAnalyticsOut(Schema):
    total_revenue: float
    paid_revenue: float
    overdue_revenue: float
    pending_revenue: float

    status_counts: InvoiceStatusStats
    revenue_by_month: List[MonthlyRevenueOut]
    top_clients: List[TopClientOut]
