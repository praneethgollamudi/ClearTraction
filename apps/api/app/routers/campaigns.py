from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai import generate_outreach_draft
from app.database import get_db
from app.models import Campaign, Draft, DraftStatus, Lead
from app.schemas import (
    CampaignCreate,
    CampaignOut,
    CampaignUpdate,
    DraftOut,
    DraftUpdate,
    GenerateDraftsRequest,
)

router = APIRouter(tags=["campaigns"])


def _campaign_out(campaign: Campaign) -> CampaignOut:
    draft_count = len(campaign.drafts)
    approved_count = sum(
        1 for d in campaign.drafts if d.status in (DraftStatus.approved, DraftStatus.sent)
    )
    sent_count = sum(1 for d in campaign.drafts if d.status == DraftStatus.sent)
    return CampaignOut.model_validate(campaign).model_copy(
        update={
            "draft_count": draft_count,
            "approved_count": approved_count,
            "sent_count": sent_count,
        }
    )


def _draft_out(draft: Draft) -> DraftOut:
    return DraftOut.model_validate(draft).model_copy(
        update={
            "lead_name": draft.lead.name if draft.lead else None,
            "lead_email": draft.lead.email if draft.lead else None,
        }
    )


@router.post("/campaigns", response_model=CampaignOut)
def create_campaign(payload: CampaignCreate, db: Session = Depends(get_db)):
    campaign = Campaign(name=payload.name, channel=payload.channel)
    db.add(campaign)
    db.commit()
    db.refresh(campaign)
    return _campaign_out(campaign)


@router.get("/campaigns", response_model=list[CampaignOut])
def list_campaigns(db: Session = Depends(get_db)):
    campaigns = db.scalars(select(Campaign).order_by(Campaign.created_at.desc())).all()
    return [_campaign_out(c) for c in campaigns]


@router.patch("/campaigns/{campaign_id}", response_model=CampaignOut)
def update_campaign(
    campaign_id: str, payload: CampaignUpdate, db: Session = Depends(get_db)
):
    campaign = db.get(Campaign, campaign_id)
    if campaign is None:
        raise HTTPException(404, "Campaign not found")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(campaign, field, value)

    db.commit()
    db.refresh(campaign)
    return _campaign_out(campaign)


@router.post("/campaigns/{campaign_id}/generate", response_model=list[DraftOut])
def generate_drafts(
    campaign_id: str, payload: GenerateDraftsRequest, db: Session = Depends(get_db)
):
    campaign = db.get(Campaign, campaign_id)
    if campaign is None:
        raise HTTPException(404, "Campaign not found")

    leads = db.scalars(select(Lead).where(Lead.id.in_(payload.lead_ids))).all()
    if not leads:
        raise HTTPException(400, "No matching leads found")

    drafts: list[Draft] = []
    for lead in leads:
        subject, body = generate_outreach_draft(lead, campaign.channel)
        draft = Draft(
            campaign_id=campaign.id,
            lead_id=lead.id,
            channel=campaign.channel,
            subject=subject,
            body=body,
        )
        db.add(draft)
        drafts.append(draft)

    db.commit()
    for draft in drafts:
        db.refresh(draft)
    return [_draft_out(d) for d in drafts]


@router.get("/drafts", response_model=list[DraftOut])
def list_drafts(
    campaign_id: str | None = None,
    status: DraftStatus | None = None,
    db: Session = Depends(get_db),
):
    query = select(Draft)
    if campaign_id is not None:
        query = query.where(Draft.campaign_id == campaign_id)
    if status is not None:
        query = query.where(Draft.status == status)
    query = query.order_by(Draft.created_at.desc())
    drafts = db.scalars(query).all()
    return [_draft_out(d) for d in drafts]


@router.patch("/drafts/{draft_id}", response_model=DraftOut)
def update_draft(draft_id: str, payload: DraftUpdate, db: Session = Depends(get_db)):
    draft = db.get(Draft, draft_id)
    if draft is None:
        raise HTTPException(404, "Draft not found")
    if draft.status != DraftStatus.pending:
        raise HTTPException(400, "Only pending drafts can be edited")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(draft, field, value)

    db.commit()
    db.refresh(draft)
    return _draft_out(draft)


@router.post("/drafts/{draft_id}/approve", response_model=DraftOut)
def approve_draft(draft_id: str, db: Session = Depends(get_db)):
    draft = db.get(Draft, draft_id)
    if draft is None:
        raise HTTPException(404, "Draft not found")

    draft.status = DraftStatus.approved
    draft.approved_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(draft)
    return _draft_out(draft)


@router.post("/drafts/{draft_id}/reject", response_model=DraftOut)
def reject_draft(draft_id: str, db: Session = Depends(get_db)):
    draft = db.get(Draft, draft_id)
    if draft is None:
        raise HTTPException(404, "Draft not found")

    draft.status = DraftStatus.rejected
    db.commit()
    db.refresh(draft)
    return _draft_out(draft)


@router.post("/drafts/{draft_id}/send", response_model=DraftOut)
def send_draft(draft_id: str, db: Session = Depends(get_db)):
    draft = db.get(Draft, draft_id)
    if draft is None:
        raise HTTPException(404, "Draft not found")
    if draft.status != DraftStatus.approved:
        raise HTTPException(400, "Only approved drafts can be sent")

    draft.status = DraftStatus.sent
    draft.sent_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(draft)
    return _draft_out(draft)
