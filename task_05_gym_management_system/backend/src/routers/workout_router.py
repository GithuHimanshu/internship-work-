import uuid
from datetime import date, datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from core.dependencies import get_current_member, get_current_trainer, require_roles
from database.database import get_db
from models.member_model import Member
from models.trainer_model import Trainer
from models.member_feature_model import WorkoutCompletion
from models.workout_model import WorkoutExercise, WorkoutPlan, WorkoutPlanHistory
from schemas.member_feature_schema import (
    WorkoutCompletionCreate,
    WorkoutCompletionResponse,
)
from schemas.workout_schema import (
    WorkoutPlanHistoryResponse,
    WorkoutPlanResponse,
    WorkoutPlanUpdate,
)
from services.database import commit_or_conflict

router = APIRouter(
    prefix="/api/v1/workouts",
    tags=["Workouts"],
    dependencies=[Depends(require_roles("trainer", "member"))],
)


def _plan_response(
    plan: WorkoutPlan,
    member: Member,
    trainer: Trainer,
) -> WorkoutPlanResponse:
    return WorkoutPlanResponse(
        id=plan.id,
        member_id=member.id,
        member_name=member.full_name,
        trainer_id=trainer.id,
        trainer_name=trainer.full_name,
        title=plan.title,
        notes=plan.notes,
        exercises=[
            {
                "id": exercise.id,
                "day_label": exercise.day_label,
                "name": exercise.name,
                "sets": exercise.sets,
                "reps": exercise.reps,
                "rest_seconds": exercise.rest_seconds,
                "notes": exercise.notes,
            }
            for exercise in plan.exercises
        ],
        created_at=plan.created_at,
        updated_at=plan.updated_at,
    )


def _assigned_member(
    trainer: Trainer,
    member_id: uuid.UUID,
    db: Session,
) -> Member:
    member = db.scalar(
        select(Member).where(
            Member.id == member_id,
            Member.trainer_id == trainer.id,
            Member.owner_admin_id == trainer.owner_admin_id,
            Member.deleted_at.is_(None),
        )
    )
    if member is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assigned member not found.",
        )
    return member


@router.get("/me", response_model=WorkoutPlanResponse | None)
def get_my_workout_plan(
    member: Annotated[Member, Depends(get_current_member)],
    db: Annotated[Session, Depends(get_db)],
) -> WorkoutPlanResponse | None:
    if member.trainer_id is None or member.owner_admin_id is None:
        return None

    trainer = db.scalar(
        select(Trainer).where(
            Trainer.id == member.trainer_id,
            Trainer.owner_admin_id == member.owner_admin_id,
            Trainer.deleted_at.is_(None),
        )
    )
    if trainer is None:
        return None
    plan = db.scalar(
        select(WorkoutPlan)
        .options(selectinload(WorkoutPlan.exercises))
        .where(
            WorkoutPlan.member_id == member.id,
            WorkoutPlan.owner_admin_id == member.owner_admin_id,
        )
    )
    return _plan_response(plan, member, trainer) if plan is not None else None


@router.get(
    "/me/completions",
    response_model=list[WorkoutCompletionResponse],
)
def get_my_workout_completions(
    member: Annotated[Member, Depends(get_current_member)],
    db: Annotated[Session, Depends(get_db)],
) -> list[WorkoutCompletionResponse]:
    completions = db.scalars(
        select(WorkoutCompletion)
        .options(selectinload(WorkoutCompletion.plan))
        .where(WorkoutCompletion.member_id == member.id)
        .order_by(
            WorkoutCompletion.completion_date.desc(),
            WorkoutCompletion.completed_at.desc(),
        )
        .limit(100)
    ).all()
    return [
        WorkoutCompletionResponse(
            id=completion.id,
            plan_id=completion.plan_id,
            plan_title=completion.plan.title,
            day_label=completion.day_label,
            completion_date=completion.completion_date,
            completed_at=completion.completed_at,
        )
        for completion in completions
    ]


@router.post(
    "/me/completions",
    response_model=WorkoutCompletionResponse,
    status_code=status.HTTP_201_CREATED,
)
def mark_workout_complete(
    data: WorkoutCompletionCreate,
    member: Annotated[Member, Depends(get_current_member)],
    db: Annotated[Session, Depends(get_db)],
) -> WorkoutCompletionResponse:
    plan = db.scalar(
        select(WorkoutPlan)
        .options(selectinload(WorkoutPlan.exercises))
        .where(
            WorkoutPlan.member_id == member.id,
            WorkoutPlan.owner_admin_id == member.owner_admin_id,
        )
    )
    if plan is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Your trainer has not added a workout plan yet.",
        )
    if not any(exercise.day_label == data.day_label for exercise in plan.exercises):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="That training day is not part of your current workout plan.",
        )

    completion_date = date.today()
    completion = db.scalar(
        select(WorkoutCompletion)
        .options(selectinload(WorkoutCompletion.plan))
        .where(
            WorkoutCompletion.member_id == member.id,
            WorkoutCompletion.plan_id == plan.id,
            WorkoutCompletion.day_label == data.day_label,
            WorkoutCompletion.completion_date == completion_date,
        )
    )
    if completion is None:
        completion = WorkoutCompletion(
            member_id=member.id,
            plan_id=plan.id,
            day_label=data.day_label,
            completion_date=completion_date,
        )
        db.add(completion)
        commit_or_conflict(db, "Workout completion could not be saved.")
        db.refresh(completion)

    return WorkoutCompletionResponse(
        id=completion.id,
        plan_id=completion.plan_id,
        plan_title=plan.title,
        day_label=completion.day_label,
        completion_date=completion.completion_date,
        completed_at=completion.completed_at,
    )


@router.get(
    "/members/{member_id}",
    response_model=WorkoutPlanResponse | None,
)
def get_member_workout_plan(
    member_id: uuid.UUID,
    trainer: Annotated[Trainer, Depends(get_current_trainer)],
    db: Annotated[Session, Depends(get_db)],
) -> WorkoutPlanResponse | None:
    member = _assigned_member(trainer, member_id, db)
    plan = db.scalar(
        select(WorkoutPlan)
        .options(selectinload(WorkoutPlan.exercises))
        .where(
            WorkoutPlan.member_id == member.id,
            WorkoutPlan.owner_admin_id == trainer.owner_admin_id,
        )
    )
    return _plan_response(plan, member, trainer) if plan is not None else None


@router.get(
    "/members/{member_id}/history",
    response_model=list[WorkoutPlanHistoryResponse],
)
def get_member_workout_plan_history(
    member_id: uuid.UUID,
    trainer: Annotated[Trainer, Depends(get_current_trainer)],
    db: Annotated[Session, Depends(get_db)],
) -> list[WorkoutPlanHistoryResponse]:
    member = _assigned_member(trainer, member_id, db)
    history = db.execute(
        select(WorkoutPlanHistory, Trainer.full_name)
        .join(Trainer, WorkoutPlanHistory.trainer_id == Trainer.id)
        .where(
            WorkoutPlanHistory.member_id == member.id,
            WorkoutPlanHistory.owner_admin_id == trainer.owner_admin_id,
        )
        .order_by(
            WorkoutPlanHistory.saved_at.desc(),
            WorkoutPlanHistory.id.desc(),
        )
    ).all()
    return [
        WorkoutPlanHistoryResponse(
            id=version.id,
            workout_plan_id=version.workout_plan_id,
            member_id=version.member_id,
            trainer_id=version.trainer_id,
            trainer_name=trainer_name,
            title=version.title,
            notes=version.notes,
            exercises=version.exercises,
            saved_at=version.saved_at,
        )
        for version, trainer_name in history
    ]


@router.patch(
    "/members/{member_id}",
    response_model=WorkoutPlanResponse,
)
def save_member_workout_plan(
    member_id: uuid.UUID,
    data: WorkoutPlanUpdate,
    trainer: Annotated[Trainer, Depends(get_current_trainer)],
    db: Annotated[Session, Depends(get_db)],
) -> WorkoutPlanResponse:
    member = _assigned_member(trainer, member_id, db)
    if trainer.owner_admin_id is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Your trainer account is not linked to a gym admin.",
        )

    plan = db.scalar(
        select(WorkoutPlan)
        .options(selectinload(WorkoutPlan.exercises))
        .where(WorkoutPlan.member_id == member.id)
    )
    if plan is None:
        plan = WorkoutPlan(
            member_id=member.id,
            trainer_id=trainer.id,
            owner_admin_id=trainer.owner_admin_id,
            title=data.title,
            notes=data.notes,
        )
        db.add(plan)
    else:
        if plan.owner_admin_id != trainer.owner_admin_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Workout plan not found.",
            )
        plan.trainer_id = trainer.id
        plan.title = data.title
        plan.notes = data.notes

    plan.exercises = [
        WorkoutExercise(
            position=position,
            day_label=exercise.day_label,
            name=exercise.name,
            sets=exercise.sets,
            reps=exercise.reps,
            rest_seconds=exercise.rest_seconds,
            notes=exercise.notes,
        )
        for position, exercise in enumerate(data.exercises)
    ]
    db.flush()
    latest_saved_at = db.scalar(
        select(WorkoutPlanHistory.saved_at)
        .where(WorkoutPlanHistory.workout_plan_id == plan.id)
        .order_by(
            WorkoutPlanHistory.saved_at.desc(),
            WorkoutPlanHistory.id.desc(),
        )
        .limit(1)
    )
    saved_at = datetime.now(timezone.utc)
    if latest_saved_at is not None:
        if latest_saved_at.tzinfo is None:
            latest_saved_at = latest_saved_at.replace(tzinfo=timezone.utc)
        if saved_at <= latest_saved_at:
            saved_at = latest_saved_at + timedelta(microseconds=1)
    db.add(
        WorkoutPlanHistory(
            workout_plan_id=plan.id,
            member_id=member.id,
            trainer_id=trainer.id,
            owner_admin_id=trainer.owner_admin_id,
            title=data.title,
            notes=data.notes,
            exercises=[
                exercise.model_dump()
                for exercise in data.exercises
            ],
            saved_at=saved_at,
        )
    )
    commit_or_conflict(db, "Workout plan could not be saved.")
    saved_plan = db.scalar(
        select(WorkoutPlan)
        .options(selectinload(WorkoutPlan.exercises))
        .where(WorkoutPlan.member_id == member.id)
    )
    if saved_plan is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Workout plan was saved but could not be reloaded.",
        )
    return _plan_response(saved_plan, member, trainer)
