from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional
from ninja import Schema


class CompanyIn(Schema):
    name: str
    tax_id: Optional[str] = None
    address: Optional[str] = None
    is_active: bool = True


class CompanyOut(Schema):
    id: int
    name: str
    tax_id: Optional[str]
    address: Optional[str]
    is_active: bool


class InvoiceItemIn(Schema):
    description: str
    quantity: int = 1
    unit_price: Decimal


class InvoiceItemOut(Schema):
    id: int
    description: str
    quantity: int
    unit_price: Decimal
    total: Decimal

class InvoiceIn(Schema):
    client_name: str
    client_email: str
    client_address: str
    issue_date: Optional[date] = None
    due_date: Optional[date] = None
    status: Optional[str] = "draft"
    items: List[InvoiceItemIn] = []


class InvoiceUpdate(Schema):
    issue_date: Optional[date] = None
    due_date: Optional[date] = None
    status: Optional[str] = None
    items: Optional[List[InvoiceItemIn]] = None


class InvoiceOut(Schema):
    id: int
    invoice_number: str
    client_name: str
    client_email: str
    client_address: str
    issue_date: date
    due_date: date
    status: str
    total_amount: Decimal
    created_at: datetime
    updated_at: datetime
    items: List[InvoiceItemOut]

class InvoiceStatusUpdateOut(Schema):
    id: int
    invoice_number: str
    status: str
    updated_at: Optional[str]

class ErrorOut(Schema):
    detail: str