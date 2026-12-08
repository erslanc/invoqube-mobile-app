from unittest.mock import patch

from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework_simplejwt.tokens import AccessToken

from billing.models import Invoice, InvoiceItem
from user.models import User


class InvoiceAuthorizationTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(email="owner@example.com", password="pass")
        self.other = User.objects.create_user(email="other@example.com", password="pass")
        self.invoice = Invoice.objects.create(client_name="Client", created_by=self.owner)
        InvoiceItem.objects.create(invoice=self.invoice, description="Work", unit_price=10)

    def auth_headers(self, user):
        return {"HTTP_AUTHORIZATION": f"Bearer {AccessToken.for_user(user)}"}

    def test_requests_without_valid_token_are_rejected(self):
        url = f"/api/invoices/{self.invoice.id}"
        self.assertEqual(self.client.get(url).status_code, 401)
        self.assertEqual(
            self.client.get(url, HTTP_AUTHORIZATION="Bearer invalid").status_code, 401
        )
        self.assertEqual(self.client.get("/api/analytics/").status_code, 401)

    def test_owner_can_access_invoice(self):
        response = self.client.get(f"/api/invoices/{self.invoice.id}", **self.auth_headers(self.owner))
        self.assertEqual(response.status_code, 200)

    def test_other_user_cannot_access_invoice(self):
        headers = self.auth_headers(self.other)
        base = f"/api/invoices/{self.invoice.id}"

        self.assertEqual(self.client.get(base, **headers).status_code, 404)
        self.assertEqual(self.client.get(f"{base}/items", **headers).status_code, 404)
        self.assertEqual(self.client.get(f"{base}/pdf-link", **headers).status_code, 404)
        self.assertEqual(
            self.client.put(base, data={"client_name": "Hacked"}, content_type="application/json", **headers).status_code,
            404,
        )
        self.assertEqual(self.client.post(f"{base}/mark-paid", **headers).status_code, 404)
        self.assertEqual(self.client.delete(base, **headers).status_code, 404)

        self.invoice.refresh_from_db()
        self.assertEqual(self.invoice.client_name, "Client")
        self.assertEqual(self.invoice.status, "draft")


@override_settings(CACHES={"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}})
class AnalyticsCacheTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(email="owner@example.com", password="pass")
        self.headers = {"HTTP_AUTHORIZATION": f"Bearer {AccessToken.for_user(self.user)}"}
        self.invoice = Invoice.objects.create(client_name="Client", status="paid", created_by=self.user)
        InvoiceItem.objects.create(invoice=self.invoice, description="Work", unit_price=10)

    def get_paid_revenue(self):
        return self.client.get("/api/analytics/", **self.headers).json()["paid_revenue"]

    def test_analytics_are_served_from_cache(self):
        self.get_paid_revenue()
        with self.assertNumQueries(1):  # user lookup in JWTAuth only
            self.assertEqual(self.get_paid_revenue(), 10)

    def test_cache_is_invalidated_when_items_change(self):
        self.assertEqual(self.get_paid_revenue(), 10)
        item = InvoiceItem.objects.create(invoice=self.invoice, description="More", unit_price=5)
        self.assertEqual(self.get_paid_revenue(), 15)
        item.delete()
        self.assertEqual(self.get_paid_revenue(), 10)

    def test_cache_is_invalidated_when_invoice_changes(self):
        self.assertEqual(self.get_paid_revenue(), 10)
        self.invoice.status = "sent"
        self.invoice.save()
        self.assertEqual(self.get_paid_revenue(), 0)
        self.invoice.delete()
        self.assertEqual(self.get_paid_revenue(), 0)


class InvoiceApiErrorTests(TestCase):
    """Invalid requests get a 4xx, never a 500"""

    def setUp(self):
        self.user = User.objects.create_user(email="user@example.com", password="pass")
        self.headers = {"HTTP_AUTHORIZATION": f"Bearer {AccessToken.for_user(self.user)}"}

    def post_json(self, url, data):
        return self.client.post(url, data=data, content_type="application/json", **self.headers)

    def test_create_invoice_without_dates_uses_defaults(self):
        response = self.post_json("/api/invoices/new/", {
            "client_name": "Client", "client_email": "c@example.com", "client_address": "Street 1",
            "items": [{"description": "Work", "unit_price": "10.00"}],
        })
        self.assertEqual(response.status_code, 200)
        invoice = Invoice.objects.get(id=response.json()["id"])
        self.assertIsNotNone(invoice.issue_date)
        self.assertIsNotNone(invoice.due_date)
        self.assertEqual(invoice.status, "draft")

    def test_update_with_null_dates_keeps_existing_dates(self):
        invoice = Invoice.objects.create(client_name="Client", created_by=self.user)
        response = self.client.put(
            f"/api/invoices/{invoice.id}", data={"issue_date": None, "due_date": None},
            content_type="application/json", **self.headers,
        )
        self.assertEqual(response.status_code, 200)
        refreshed = Invoice.objects.get(id=invoice.id)
        self.assertEqual(refreshed.issue_date, invoice.issue_date)
        self.assertEqual(refreshed.due_date, invoice.due_date)

    def test_mark_paid_twice_is_rejected(self):
        invoice = Invoice.objects.create(client_name="Client", created_by=self.user)
        url = f"/api/invoices/{invoice.id}/mark-paid"
        self.assertEqual(self.post_json(url, {}).status_code, 200)
        response = self.post_json(url, {})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["detail"], "Invoice is already marked as paid")

    def test_pdf_token_cannot_be_reused(self):
        invoice = Invoice.objects.create(client_name="Client", created_by=self.user)
        url = self.client.get(f"/api/invoices/{invoice.id}/pdf-link", **self.headers).json()["url"]
        with patch("billing.api.render_invoice_pdf", return_value=b"%PDF-1.7"):
            self.assertEqual(self.client.get(url).status_code, 200)
            response = self.client.get(url)
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["detail"], "Token expired or used")
