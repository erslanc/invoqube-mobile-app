from datetime import datetime
from typing import List, Optional

from django.shortcuts import get_object_or_404
from ninja import Router

from scheduling.models import Appointment
from scheduling.schemas import AppointmentIn, AppointmentOut

router = Router()


def get_user_appointment(request, appointment_id):
    # Other users' appointments are reported as missing (404), not forbidden.
    return get_object_or_404(Appointment, id=appointment_id, owner=request.auth)


@router.get("/", response=List[AppointmentOut])
def list_appointments(request, start: Optional[datetime] = None, end: Optional[datetime] = None):
    """The user's appointments, optionally limited to start <= starts_at < end."""
    qs = Appointment.objects.filter(owner=request.auth)
    if start:
        qs = qs.filter(starts_at__gte=start)
    if end:
        qs = qs.filter(starts_at__lt=end)
    return qs


@router.post("/", response={201: AppointmentOut})
def create_appointment(request, data: AppointmentIn):
    return 201, Appointment.objects.create(owner=request.auth, **data.dict())


@router.get("/{appointment_id}", response=AppointmentOut)
def get_appointment(request, appointment_id: int):
    return get_user_appointment(request, appointment_id)


@router.put("/{appointment_id}", response=AppointmentOut)
def update_appointment(request, appointment_id: int, data: AppointmentIn):
    appointment = get_user_appointment(request, appointment_id)
    for field, value in data.dict().items():
        setattr(appointment, field, value)
    appointment.save()
    return appointment


@router.delete("/{appointment_id}", response={204: None})
def delete_appointment(request, appointment_id: int):
    get_user_appointment(request, appointment_id).delete()
    return 204, None
