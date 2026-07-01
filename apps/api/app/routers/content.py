from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai import generate_content as ai_generate_content
from app.database import get_db
from app.models import ContentPiece, ContentStatus, ContentType
from app.schemas import ContentGenerateRequest, ContentOut, ContentUpdate

router = APIRouter(prefix="/content", tags=["content"])


@router.post("/generate", response_model=ContentOut)
def generate(payload: ContentGenerateRequest, db: Session = Depends(get_db)):
    title, body = ai_generate_content(payload.type, payload.topic)
    piece = ContentPiece(type=payload.type, topic=payload.topic, title=title, body=body)
    db.add(piece)
    db.commit()
    db.refresh(piece)
    return piece


@router.get("", response_model=list[ContentOut])
def list_content(
    type: ContentType | None = None,
    status: ContentStatus | None = None,
    db: Session = Depends(get_db),
):
    query = select(ContentPiece)
    if type is not None:
        query = query.where(ContentPiece.type == type)
    if status is not None:
        query = query.where(ContentPiece.status == status)
    query = query.order_by(ContentPiece.created_at.desc())
    return db.scalars(query).all()


@router.patch("/{content_id}", response_model=ContentOut)
def update_content(content_id: str, payload: ContentUpdate, db: Session = Depends(get_db)):
    piece = db.get(ContentPiece, content_id)
    if piece is None:
        raise HTTPException(404, "Content not found")

    updates = payload.model_dump(exclude_unset=True)
    if updates.get("status") == ContentStatus.published:
        piece.published_at = datetime.now(timezone.utc)

    for field, value in updates.items():
        setattr(piece, field, value)

    db.commit()
    db.refresh(piece)
    return piece


@router.delete("/{content_id}", status_code=204)
def delete_content(content_id: str, db: Session = Depends(get_db)):
    piece = db.get(ContentPiece, content_id)
    if piece is None:
        raise HTTPException(404, "Content not found")
    db.delete(piece)
    db.commit()
