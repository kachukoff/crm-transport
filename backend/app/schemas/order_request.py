from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field, field_validator


class OrderRequestCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    phone: str = Field(..., min_length=5, max_length=50)
    email: Optional[EmailStr] = None
    from_address: str = Field(..., min_length=2, max_length=255)
    to_address: str = Field(..., min_length=2, max_length=255)
    cargo_name: Optional[str] = Field(None, max_length=255)
    weight_kg: Optional[int] = Field(None, gt=0)
    comment: Optional[str] = Field(None, max_length=2000)

    @field_validator("from_address", "to_address")
    @classmethod
    def strip_address(cls, value: str) -> str:
        return value.strip()

    @field_validator("to_address")
    @classmethod
    def addresses_must_differ(cls, value: str, info):
        from_address = info.data.get("from_address")
        if from_address and value.lower() == from_address.lower():
            raise ValueError("Адрес отправления и назначения не должны совпадать")
        return value


class OrderRequestResponse(BaseModel):
    id: int
    name: str
    phone: str
    email: Optional[str] = None
    from_address: str
    to_address: str
    cargo_name: Optional[str] = None
    weight_kg: Optional[int] = None
    comment: Optional[str] = None
    status: str
    order_id: Optional[int] = None
    created_at: datetime
    processed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class OrderRequestListResponse(BaseModel):
    items: list[OrderRequestResponse]
    total: int
    limit: int
    offset: int


class OrderRequestStatusUpdate(BaseModel):
    status: str

    @field_validator("status")
    @classmethod
    def validate_status(cls, value: str) -> str:
        allowed = {"new", "processed", "rejected"}
        if value not in allowed:
            raise ValueError("Недопустимый статус заявки")
        return value


class OrderRequestConvertResponse(BaseModel):
    request_id: int
    order_id: int


class PublicEstimateRequest(BaseModel):
    from_address: str = Field(..., min_length=2, max_length=255)
    to_address: str = Field(..., min_length=2, max_length=255)
    weight_kg: int = Field(..., gt=0)
    vehicle_type: str = Field('gazelle', max_length=50)


class PublicEstimateResponse(BaseModel):
    from_address: str
    to_address: str
    distance_km: float
    weight_kg: int
    vehicle_type: str
    estimated_price: float