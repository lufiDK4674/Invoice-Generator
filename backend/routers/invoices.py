from __future__ import annotations
import uuid
from decimal import Decimal
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session, joinedload

import models
import schemas
from database import get_db
from services.pdf_generator import generate_invoice_pdf, amount_to_words

router = APIRouter(prefix="/invoices", tags=["invoices"])


# ─────────────────── helpers ──────────────────────────────────────────────────

def _compute_totals(items_data):
    subtotal = Decimal("0.00")
    for item in items_data:
        subtotal += Decimal(str(item.quantity)) * Decimal(str(item.rate))
    return subtotal, subtotal


def _get_or_404(invoice_id: UUID, db: Session) -> models.Invoice:
    invoice = (
        db.query(models.Invoice)
        .options(joinedload(models.Invoice.company), joinedload(models.Invoice.items))
        .filter(models.Invoice.id == invoice_id)
        .first()
    )
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice


# ─────────────────── CRUD ─────────────────────────────────────────────────────

@router.post("/", response_model=schemas.InvoiceRead, status_code=status.HTTP_201_CREATED)
def create_invoice(payload: schemas.InvoiceCreate, db: Session = Depends(get_db)):
    company = db.query(models.Company).filter(models.Company.id == payload.company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    existing = db.query(models.Invoice).filter(
        models.Invoice.invoice_number == payload.invoice_number
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail=f"Invoice number '{payload.invoice_number}' already exists.")

    subtotal, total = _compute_totals(payload.items)
    words = amount_to_words(total)

    invoice = models.Invoice(
        id=uuid.uuid4(),
        invoice_number=payload.invoice_number,
        date=payload.date,
        company_id=payload.company_id,
        customer_name=payload.customer_name,
        customer_address=payload.customer_address,
        footer_notes=payload.footer_notes,
        subtotal=subtotal,
        total=total,
        amount_words=words,
    )
    db.add(invoice)
    db.flush()

    for item_data in payload.items:
        item_total = Decimal(str(item_data.quantity)) * Decimal(str(item_data.rate))
        db.add(models.InvoiceItem(
            id=uuid.uuid4(),
            invoice_id=invoice.id,
            serial_no=item_data.serial_no,
            description=item_data.description,
            quantity=item_data.quantity,
            unit=item_data.unit,
            rate=item_data.rate,
            total=item_total,
        ))

    db.commit()
    return _get_or_404(invoice.id, db)


@router.get("/", response_model=List[schemas.InvoiceListItem])
def list_invoices(
    skip: int = 0,
    limit: int = 50,
    company_id: Optional[UUID] = None,
    db: Session = Depends(get_db),
):
    q = (
        db.query(models.Invoice)
        .options(joinedload(models.Invoice.company))
        .order_by(models.Invoice.created_at.desc())
    )
    if company_id:
        q = q.filter(models.Invoice.company_id == company_id)
    return q.offset(skip).limit(limit).all()


@router.get("/{invoice_id}", response_model=schemas.InvoiceRead)
def get_invoice(invoice_id: UUID, db: Session = Depends(get_db)):
    return _get_or_404(invoice_id, db)


@router.put("/{invoice_id}", response_model=schemas.InvoiceRead)
def update_invoice(invoice_id: UUID, payload: schemas.InvoiceUpdate, db: Session = Depends(get_db)):
    invoice = _get_or_404(invoice_id, db)

    company = db.query(models.Company).filter(models.Company.id == payload.company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    conflict = (
        db.query(models.Invoice)
        .filter(models.Invoice.invoice_number == payload.invoice_number, models.Invoice.id != invoice_id)
        .first()
    )
    if conflict:
        raise HTTPException(status_code=409, detail=f"Invoice number '{payload.invoice_number}' already exists.")

    subtotal, total = _compute_totals(payload.items)
    words = amount_to_words(total)

    invoice.invoice_number = payload.invoice_number
    invoice.date = payload.date
    invoice.company_id = payload.company_id
    invoice.customer_name = payload.customer_name
    invoice.customer_address = payload.customer_address
    invoice.footer_notes = payload.footer_notes
    invoice.subtotal = subtotal
    invoice.total = total
    invoice.amount_words = words

    db.query(models.InvoiceItem).filter(models.InvoiceItem.invoice_id == invoice_id).delete()
    for item_data in payload.items:
        item_total = Decimal(str(item_data.quantity)) * Decimal(str(item_data.rate))
        db.add(models.InvoiceItem(
            id=uuid.uuid4(),
            invoice_id=invoice.id,
            serial_no=item_data.serial_no,
            description=item_data.description,
            quantity=item_data.quantity,
            unit=item_data.unit,
            rate=item_data.rate,
            total=item_total,
        ))

    db.commit()
    return _get_or_404(invoice.id, db)


@router.delete("/{invoice_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_invoice(invoice_id: UUID, db: Session = Depends(get_db)):
    invoice = db.query(models.Invoice).filter(models.Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    db.delete(invoice)
    db.commit()


@router.get("/{invoice_id}/pdf")
def download_invoice_pdf(invoice_id: UUID, db: Session = Depends(get_db)):
    invoice = _get_or_404(invoice_id, db)
    pdf_bytes = generate_invoice_pdf(invoice)
    filename = f"invoice_{invoice.invoice_number}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
