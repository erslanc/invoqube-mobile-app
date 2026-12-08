from django.contrib import admin

from scheduling.models import Appointment


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = ('client_name', 'starts_at', 'owner')
    list_filter = ('starts_at',)
    search_fields = ('client_name', 'description')
