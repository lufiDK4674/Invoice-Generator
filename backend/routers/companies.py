import uuid
from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

import models
import schemas
from database import get_db

router = APIRouter(prefix="/companies", tags=["companies"])


@router.post("/", response_model=schemas.CompanyRead, status_code=status.HTTP_201_CREATED)
def create_company(payload: schemas.CompanyCreate, db: Session = Depends(get_db)):
    existing = db.query(models.Company).filter(models.Company.name == payload.name).first()
    if existing:
        raise HTTPException(status_code=409, detail=f"Company '{payload.name}' already exists.")
    company = models.Company(id=uuid.uuid4(), **payload.model_dump())
    db.add(company)
    db.commit()
    db.refresh(company)
    return company


@router.get("/", response_model=List[schemas.CompanyListItem])
def list_companies(db: Session = Depends(get_db)):
    return db.query(models.Company).order_by(models.Company.name).all()


@router.get("/{company_id}", response_model=schemas.CompanyRead)
def get_company(company_id: UUID, db: Session = Depends(get_db)):
    company = db.query(models.Company).filter(models.Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    return company


@router.put("/{company_id}", response_model=schemas.CompanyRead)
def update_company(company_id: UUID, payload: schemas.CompanyUpdate, db: Session = Depends(get_db)):
    company = db.query(models.Company).filter(models.Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    conflict = (
        db.query(models.Company)
        .filter(models.Company.name == payload.name, models.Company.id != company_id)
        .first()
    )
    if conflict:
        raise HTTPException(status_code=409, detail=f"Company '{payload.name}' already exists.")
    for field, value in payload.model_dump().items():
        setattr(company, field, value)
    db.commit()
    db.refresh(company)
    return company


@router.delete("/{company_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_company(company_id: UUID, db: Session = Depends(get_db)):
    company = db.query(models.Company).filter(models.Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    # Guard: don't delete if invoices exist
    if company.invoices:
        raise HTTPException(
            status_code=409,
            detail=f"Cannot delete company — {len(company.invoices)} invoice(s) are linked to it.",
        )
    db.delete(company)
    db.commit()
