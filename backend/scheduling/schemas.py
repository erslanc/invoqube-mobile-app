from datetime import datetime

from ninja import Schema
from pydantic import field_validator


class AppointmentIn(Schema):
    client_name: str
    client_address: str = ""
    description: str = ""
    # ISO 8601 with a UTC offset, e.g. 2026-12-08T10:00:00+01:00
    starts_at: datetime

    @field_validator("client_name")
    @classmethod
    def client_name_not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Client name is required")
        return value

    @field_validator("starts_at")
    @classmethod
    def starts_at_has_offset(cls, value: datetime) -> datetime:
        if value.tzinfo is None:
            raise ValueError("starts_at must include a UTC offset")
        return value


class AppointmentOut(Schema):
    id: int
    client_name: str
    client_address: str
    description: str
    starts_at: datetime
    created_at: datetime
    updated_at: datetime
