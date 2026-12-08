from django.conf import settings
from django.db import models


class Appointment(models.Model):
    """A client appointment on the user's schedule."""

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='appointments'
    )
    client_name = models.CharField(max_length=255)
    client_address = models.TextField(blank=True)
    description = models.TextField(blank=True)
    starts_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['starts_at']

    def __str__(self):
        return f"{self.client_name} at {self.starts_at:%Y-%m-%d %H:%M}"
