from datetime import datetime, timezone

from django.test import TestCase
from rest_framework_simplejwt.tokens import AccessToken

from scheduling.models import Appointment
from user.models import User


class AppointmentApiTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(email="owner@example.com", password="pass")
        self.other = User.objects.create_user(email="other@example.com", password="pass")
        self.appointment = Appointment.objects.create(
            owner=self.owner,
            client_name="Northwind",
            starts_at=datetime(2026, 1, 8, 10, 0, tzinfo=timezone.utc),
        )

    def headers(self, user):
        return {"HTTP_AUTHORIZATION": f"Bearer {AccessToken.for_user(user)}"}

    def payload(self, **overrides):
        return {
            "client_name": "Bluefield",
            "client_address": "456 Oak Ave",
            "description": "Logo review",
            "starts_at": "2026-01-09T14:00:00+01:00",
            **overrides,
        }

    def test_requires_token(self):
        self.assertEqual(self.client.get("/api/appointments/").status_code, 401)

    def test_create_list_update_delete(self):
        headers = self.headers(self.owner)

        response = self.client.post(
            "/api/appointments/", self.payload(), content_type="application/json", **headers
        )
        self.assertEqual(response.status_code, 201)
        created = response.json()
        self.assertEqual(created["client_name"], "Bluefield")
        self.assertEqual(
            Appointment.objects.get(id=created["id"]).starts_at,
            datetime(2026, 1, 9, 13, 0, tzinfo=timezone.utc),
        )

        names = [a["client_name"] for a in self.client.get("/api/appointments/", **headers).json()]
        self.assertEqual(names, ["Northwind", "Bluefield"])

        url = f"/api/appointments/{created['id']}"
        response = self.client.put(
            url, self.payload(description="Moved"), content_type="application/json", **headers
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["description"], "Moved")

        self.assertEqual(self.client.delete(url, **headers).status_code, 204)
        self.assertFalse(Appointment.objects.filter(id=created["id"]).exists())

    def test_list_filters_by_range(self):
        Appointment.objects.create(
            owner=self.owner,
            client_name="Later",
            starts_at=datetime(2026, 2, 1, 9, 0, tzinfo=timezone.utc),
        )
        response = self.client.get(
            "/api/appointments/",
            {"start": "2026-01-01T00:00:00Z", "end": "2026-02-01T00:00:00Z"},
            **self.headers(self.owner),
        )
        self.assertEqual([a["client_name"] for a in response.json()], ["Northwind"])

    def test_rejects_blank_name_and_naive_time(self):
        headers = self.headers(self.owner)
        for bad in (self.payload(client_name="  "), self.payload(starts_at="2026-01-09T14:00:00")):
            response = self.client.post(
                "/api/appointments/", bad, content_type="application/json", **headers
            )
            self.assertEqual(response.status_code, 422)

    def test_other_user_cannot_see_or_change(self):
        headers = self.headers(self.other)
        url = f"/api/appointments/{self.appointment.id}"

        self.assertEqual(self.client.get("/api/appointments/", **headers).json(), [])
        self.assertEqual(self.client.get(url, **headers).status_code, 404)
        self.assertEqual(
            self.client.put(url, self.payload(), content_type="application/json", **headers).status_code,
            404,
        )
        self.assertEqual(self.client.delete(url, **headers).status_code, 404)

        self.appointment.refresh_from_db()
        self.assertEqual(self.appointment.client_name, "Northwind")
