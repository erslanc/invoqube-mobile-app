from unittest import mock

from django.test import TestCase, override_settings


@override_settings(CACHES={"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}})
class HealthTests(TestCase):
    def test_healthy_without_auth(self):
        response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok", "checks": {"database": "ok", "cache": "ok"}})

    def test_failing_dependency_returns_503_without_details(self):
        with mock.patch("backend.health.cache.get", side_effect=ConnectionError("redis://secret@host")):
            response = self.client.get("/api/health")
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()["checks"]["cache"], "error")
        self.assertNotIn("secret", response.content.decode())

    def test_https_behind_proxy(self):
        response = self.client.get("/api/health", HTTP_X_FORWARDED_PROTO="https")
        self.assertTrue(response.wsgi_request.is_secure())
