from __future__ import annotations
from typing import List, Optional
from decimal import Decimal
from datetime import date, datetime
from uuid import UUID
from pydantic import BaseModel, Field


# ─────────────────────────── Company ─────────────────────────────────────────

class CompanyBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    logo_url: Optional[str] = None
    reg_number: Optional[str] = None
    contact: Optional[str] = None
    footer_notes: Optional[str] = None

    class Config:
        from_attributes = True


class CompanyCreate(CompanyBase):
    pass


class CompanyUpdate(CompanyBase):
    pass


class CompanyRead(CompanyBase):
    id: UUID
    created_at: datetime

    class Config:
        from_attributes = True


class CompanyListItem(BaseModel):
    id: UUID
    name: str
    reg_number: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ─────────────────────────── Invoice Item ────────────────────────────────────

class InvoiceItemBase(BaseModel):
    serial_no: int = Field(..., ge=1)
    description: str = Field(..., min_length=1, max_length=500)
    quantity: Decimal = Field(..., gt=0)
    unit: str = Field(default="Nos", max_length=50)
    rate: Decimal = Field(..., gt=0)

    class Config:
        from_attributes = True


class InvoiceItemCreate(InvoiceItemBase):
    pass


class InvoiceItemRead(InvoiceItemBase):
    id: UUID
    invoice_id: UUID
    total: Decimal

    class Config:
        from_attributes = True


# ─────────────────────────── Invoice ─────────────────────────────────────────

class InvoiceBase(BaseModel):
    invoice_number: str = Field(..., min_length=1, max_length=50)
    date: date
    company_id: UUID
    customer_name: str = Field(..., min_length=1, max_length=255)
    customer_address: str = Field(..., min_length=1)
    footer_notes: Optional[str] = None   # per-invoice override; falls back to company

    class Config:
        from_attributes = True


class InvoiceCreate(InvoiceBase):
    items: List[InvoiceItemCreate] = Field(..., min_length=1)


class InvoiceUpdate(InvoiceBase):
    items: List[InvoiceItemCreate] = Field(..., min_length=1)


class InvoiceRead(InvoiceBase):
    id: UUID
    subtotal: Decimal
    total: Decimal
    amount_words: Optional[str]
    created_at: datetime
    company: CompanyRead
    items: List[InvoiceItemRead]

    class Config:
        from_attributes = True


class InvoiceListItem(BaseModel):
    id: UUID
    invoice_number: str
    date: date
    company: CompanyListItem
    customer_name: str
    total: Decimal
    created_at: datetime

    class Config:
        from_attributes = True
