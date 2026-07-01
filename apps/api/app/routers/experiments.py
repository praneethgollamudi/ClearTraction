from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Experiment, ExperimentStatus, Variant
from app.schemas import (
    ExperimentCreate,
    ExperimentOut,
    ExperimentStatusUpdate,
    RecordEventRequest,
    VariantResult,
)

router = APIRouter(prefix="/experiments", tags=["experiments"])


def _experiment_out(experiment: Experiment) -> ExperimentOut:
    results = []
    for variant in experiment.variants:
        rate = variant.conversions / variant.visitors if variant.visitors > 0 else 0.0
        results.append(
            VariantResult(
                id=variant.id,
                name=variant.name,
                is_control=variant.is_control,
                visitors=variant.visitors,
                conversions=variant.conversions,
                conversion_rate=round(rate, 4),
                is_winner=False,
            )
        )

    if len(results) >= 2 and any(r.visitors > 0 for r in results):
        best = max(results, key=lambda r: r.conversion_rate)
        if best.conversion_rate > 0:
            best.is_winner = True

    return ExperimentOut(
        id=experiment.id,
        name=experiment.name,
        type=experiment.type,
        status=experiment.status,
        created_at=experiment.created_at,
        started_at=experiment.started_at,
        ended_at=experiment.ended_at,
        variants=results,
    )


@router.post("", response_model=ExperimentOut)
def create_experiment(payload: ExperimentCreate, db: Session = Depends(get_db)):
    if len(payload.variants) < 2:
        raise HTTPException(400, "An experiment needs at least 2 variants")

    experiment = Experiment(name=payload.name, type=payload.type)
    db.add(experiment)
    db.flush()

    for variant_payload in payload.variants:
        db.add(
            Variant(
                experiment_id=experiment.id,
                name=variant_payload.name,
                is_control=variant_payload.is_control,
            )
        )

    db.commit()
    db.refresh(experiment)
    return _experiment_out(experiment)


@router.get("", response_model=list[ExperimentOut])
def list_experiments(db: Session = Depends(get_db)):
    experiments = db.scalars(select(Experiment).order_by(Experiment.created_at.desc())).all()
    return [_experiment_out(e) for e in experiments]


@router.patch("/{experiment_id}/status", response_model=ExperimentOut)
def update_status(
    experiment_id: str, payload: ExperimentStatusUpdate, db: Session = Depends(get_db)
):
    experiment = db.get(Experiment, experiment_id)
    if experiment is None:
        raise HTTPException(404, "Experiment not found")

    experiment.status = payload.status
    now = datetime.now(timezone.utc)
    if payload.status == ExperimentStatus.running and experiment.started_at is None:
        experiment.started_at = now
    if payload.status == ExperimentStatus.completed:
        experiment.ended_at = now

    db.commit()
    db.refresh(experiment)
    return _experiment_out(experiment)


@router.post("/{experiment_id}/record", response_model=ExperimentOut)
def record_event(
    experiment_id: str, payload: RecordEventRequest, db: Session = Depends(get_db)
):
    experiment = db.get(Experiment, experiment_id)
    if experiment is None:
        raise HTTPException(404, "Experiment not found")

    variant = db.get(Variant, payload.variant_id)
    if variant is None or variant.experiment_id != experiment_id:
        raise HTTPException(404, "Variant not found on this experiment")

    if payload.event == "visit":
        variant.visitors += 1
    elif payload.event == "conversion":
        variant.conversions += 1
    else:
        raise HTTPException(400, "event must be 'visit' or 'conversion'")

    db.commit()
    db.refresh(experiment)
    return _experiment_out(experiment)


@router.delete("/{experiment_id}", status_code=204)
def delete_experiment(experiment_id: str, db: Session = Depends(get_db)):
    experiment = db.get(Experiment, experiment_id)
    if experiment is None:
        raise HTTPException(404, "Experiment not found")
    db.delete(experiment)
    db.commit()
