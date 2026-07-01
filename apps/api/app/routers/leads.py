import csv
import io
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai import qualify_lead
from app.database import get_db
from app.duplicates import find_duplicate
from app.models import Lead, LeadStatus
from app.schemas import ImportSummary, LeadOut, LeadUpdate, QualifyResult

router = APIRouter(prefix="/leads", tags=["leads"])

# Maps common CSV header variants to our canonical field names.
COLUMN_ALIASES = {
    "email": "email",
    "email address": "email",
    "name": "name",
    "full name": "name",
    "company": "company",
    "company name": "company",
    "organization": "company",
    "title": "title",
    "job title": "title",
    "position": "title",
}


def _row_to_fields(row: dict[str, str]) -> dict[str, str]:
    fields: dict[str, str] = {}
    for raw_key, value in row.items():
        if raw_key is None:
            continue
        key = COLUMN_ALIASES.get(raw_key.strip().lower())
        if key and value:
            fields[key] = value.strip()
    return fields


@router.post("/import", response_model=ImportSummary)
async def import_leads(file: UploadFile, db: Session = Depends(get_db)):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(400, "Please upload a .csv file")

    raw = (await file.read()).decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(raw))

    imported = 0
    duplicates = 0
    total_rows = 0
    errors: list[str] = []

    for line_number, row in enumerate(reader, start=2):
        total_rows += 1
        fields = _row_to_fields(row)
        email = fields.get("email")
        if not email:
            errors.append(f"Row {line_number}: missing email, skipped")
            continue

        lead = Lead(
            name=fields.get("name"),
            email=email,
            company=fields.get("company"),
            title=fields.get("title"),
            source="csv_import",
        )

        duplicate_of = find_duplicate(db, email, lead.name, lead.company)
        if duplicate_of is not None:
            lead.is_duplicate = True
            lead.duplicate_of_id = duplicate_of.id
            duplicates += 1
        else:
            imported += 1

        db.add(lead)

    db.commit()
    return ImportSummary(
        imported=imported,
        duplicates=duplicates,
        total_rows=total_rows,
        errors=errors,
    )


@router.get("", response_model=list[LeadOut])
def list_leads(
    status: LeadStatus | None = None,
    include_duplicates: bool = False,
    db: Session = Depends(get_db),
):
    query = select(Lead)
    if status is not None:
        query = query.where(Lead.status == status)
    if not include_duplicates:
        query = query.where(Lead.is_duplicate.is_(False))
    query = query.order_by(Lead.score.desc().nulls_last(), Lead.created_at.desc())
    return db.scalars(query).all()


@router.get("/{lead_id}", response_model=LeadOut)
def get_lead(lead_id: str, db: Session = Depends(get_db)):
    lead = db.get(Lead, lead_id)
    if lead is None:
        raise HTTPException(404, "Lead not found")
    return lead


@router.patch("/{lead_id}", response_model=LeadOut)
def update_lead(lead_id: str, update: LeadUpdate, db: Session = Depends(get_db)):
    lead = db.get(Lead, lead_id)
    if lead is None:
        raise HTTPException(404, "Lead not found")

    for field, value in update.model_dump(exclude_unset=True).items():
        setattr(lead, field, value)

    db.commit()
    db.refresh(lead)
    return lead


@router.delete("/{lead_id}", status_code=204)
def delete_lead(lead_id: str, db: Session = Depends(get_db)):
    lead = db.get(Lead, lead_id)
    if lead is None:
        raise HTTPException(404, "Lead not found")
    db.delete(lead)
    db.commit()


@router.post("/{lead_id}/qualify", response_model=LeadOut)
def qualify_single_lead(lead_id: str, db: Session = Depends(get_db)):
    lead = db.get(Lead, lead_id)
    if lead is None:
        raise HTTPException(404, "Lead not found")

    score, notes = qualify_lead(lead)
    lead.score = score
    lead.qualification_notes = notes
    lead.qualified_at = datetime.now(timezone.utc)
    if lead.status == LeadStatus.new and score >= 60:
        lead.status = LeadStatus.qualified

    db.commit()
    db.refresh(lead)
    return lead


@router.post("/qualify-all", response_model=QualifyResult)
def qualify_all_leads(db: Session = Depends(get_db)):
    leads = db.scalars(
        select(Lead).where(
            Lead.is_duplicate.is_(False), Lead.qualified_at.is_(None)
        )
    ).all()

    for lead in leads:
        score, notes = qualify_lead(lead)
        lead.score = score
        lead.qualification_notes = notes
        lead.qualified_at = datetime.now(timezone.utc)
        if lead.status == LeadStatus.new and score >= 60:
            lead.status = LeadStatus.qualified

    db.commit()
    return QualifyResult(qualified=len(leads), skipped=0)
