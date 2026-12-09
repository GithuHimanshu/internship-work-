import uuid
from datetime import date, datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from core.dependencies import get_current_member, get_current_user, require_roles
from database.database import get_db
from models.member_feature_model import (
    FitnessGoal,
    FitnessProgressEntry,
    MembershipPlanChangeRequest,
    TrainerChangeRequest,
)
from models.member_model import Member
from models.membership_model import (
    MembershipPlan,
    MembershipSubscription,
)
from models.trainer_model import Trainer
from models.user_model import User
from schemas.member_feature_schema import (
    FitnessGoalCreate,
    FitnessGoalResponse,
    FitnessGoalStatusUpdate,
    FitnessProgressEntryCreate,
    FitnessProgressEntryResponse,
    FitnessProgressResponse,
    MembershipPlanChangeRequestCreate,
    MembershipPlanChangeRequestResponse,
    MembershipPlanChangeRequestReview,
    TrainerChangeRequestCreate,
    TrainerChangeRequestResponse,
    TrainerChangeRequestReview,
)
from schemas.trainer_schema import TrainerResponse
from services.database import commit_or_conflict

router = APIRouter(tags=["Member features"])


def _trainer_change_response(
    request: TrainerChangeRequest,
) -> TrainerChangeRequestResponse:
    return TrainerChangeRequestResponse(
        id=request.id,
        member_id=request.member_id,
        member_name=request.member.full_name,
        current_trainer_id=request.current_trainer_id,
        current_trainer_name=(
            request.current_trainer.full_name if request.current_trainer else None
        ),
        requested_trainer_id=request.requested_trainer_id,
        requested_trainer_name=request.requested_trainer.full_name,
        message=request.message,
        status=request.status,
        created_at=request.created_at,
        reviewed_at=request.reviewed_at,
    )


def _plan_change_response(
    request: MembershipPlanChangeRequest,
) -> MembershipPlanChangeRequestResponse:
    return MembershipPlanChangeRequestResponse(
        id=request.id,
        member_id=request.member_id,
        member_name=request.member.full_name,
        active_subscription_id=request.active_subscription_id,
        current_plan_name=request.active_subscription.plan_name,
        requested_plan_id=request.requested_plan_id,
        requested_plan_name=request.requested_plan.name,
        requested_price_inr=request.requested_plan.price_inr,
        status=request.status,
        created_at=request.created_at,
        reviewed_at=request.reviewed_at,
    )


def _trainer_change_options(db: Session, owner_admin_id: uuid.UUID) -> list[Trainer]:
    return list(
        db.scalars(
            select(Trainer)
            .where(
                Trainer.owner_admin_id == owner_admin_id,
                Trainer.deleted_at.is_(None),
                Trainer.is_active.is_(True),
            )
            .order_by(Trainer.full_name)
        ).all()
    )


@router.get(
    "/api/v1/trainers/available",
    response_model=list[TrainerResponse],
)
def get_available_trainers(
    member: Annotated[Member, Depends(get_current_member)],
    db: Annotated[Session, Depends(get_db)],
) -> list[Trainer]:
    if member.owner_admin_id is None:
        return []
    return _trainer_change_options(db, member.owner_admin_id)


@router.get(
    "/api/v1/member-requests/trainer-change/me",
    response_model=list[TrainerChangeRequestResponse],
)
def get_my_trainer_change_requests(
    member: Annotated[Member, Depends(get_current_member)],
    db: Annotated[Session, Depends(get_db)],
    limit: int = Query(default=20, ge=1, le=100),
) -> list[TrainerChangeRequestResponse]:
    requests = db.scalars(
        select(TrainerChangeRequest)
        .options(
            selectinload(TrainerChangeRequest.member),
            selectinload(TrainerChangeRequest.current_trainer),
            selectinload(TrainerChangeRequest.requested_trainer),
        )
        .where(TrainerChangeRequest.member_id == member.id)
        .order_by(TrainerChangeRequest.created_at.desc())
        .limit(limit)
    ).all()
    return [_trainer_change_response(request) for request in requests]


@router.post(
    "/api/v1/member-requests/trainer-change/me",
    response_model=TrainerChangeRequestResponse,
    status_code=status.HTTP_201_CREATED,
)
def request_trainer_change(
    data: TrainerChangeRequestCreate,
    member: Annotated[Member, Depends(get_current_member)],
    db: Annotated[Session, Depends(get_db)],
) -> TrainerChangeRequestResponse:
    if member.owner_admin_id is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Your gym has not been linked to an admin yet.",
        )
    if member.trainer_id == data.requested_trainer_id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="That trainer is already assigned to you.",
        )

    trainer = db.scalar(
        select(Trainer).where(
            Trainer.id == data.requested_trainer_id,
            Trainer.owner_admin_id == member.owner_admin_id,
            Trainer.deleted_at.is_(None),
            Trainer.is_active.is_(True),
        )
    )
    if trainer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active trainer not found in your gym.",
        )

    existing = db.scalar(
        select(TrainerChangeRequest).where(
            TrainerChangeRequest.open_member_id == member.id,
        )
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You already have a trainer change request under review.",
        )

    request = TrainerChangeRequest(
        member_id=member.id,
        owner_admin_id=member.owner_admin_id,
        current_trainer_id=member.trainer_id,
        requested_trainer_id=trainer.id,
        message=data.message,
        open_member_id=member.id,
        member=member,
        requested_trainer=trainer,
    )
    db.add(request)
    commit_or_conflict(db, "Trainer change request could not be submitted.")
    db.refresh(request)
    request.current_trainer = (
        db.get(Trainer, member.trainer_id) if member.trainer_id else None
    )
    return _trainer_change_response(request)


@router.get(
    "/api/v1/member-requests/trainer-change",
    response_model=list[TrainerChangeRequestResponse],
    dependencies=[Depends(require_roles("admin"))],
)
def get_trainer_change_requests(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    limit: int = Query(default=100, ge=1, le=100),
) -> list[TrainerChangeRequestResponse]:
    requests = db.scalars(
        select(TrainerChangeRequest)
        .options(
            selectinload(TrainerChangeRequest.member),
            selectinload(TrainerChangeRequest.current_trainer),
            selectinload(TrainerChangeRequest.requested_trainer),
        )
        .where(TrainerChangeRequest.owner_admin_id == current_user.id)
        .order_by(TrainerChangeRequest.created_at.desc())
        .limit(limit)
    ).all()
    return [_trainer_change_response(request) for request in requests]


@router.post(
    "/api/v1/member-requests/trainer-change/{request_id}/review",
    response_model=TrainerChangeRequestResponse,
    dependencies=[Depends(require_roles("admin"))],
)
def review_trainer_change_request(
    request_id: uuid.UUID,
    data: TrainerChangeRequestReview,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> TrainerChangeRequestResponse:
    request = db.scalar(
        select(TrainerChangeRequest)
        .options(
            selectinload(TrainerChangeRequest.member),
            selectinload(TrainerChangeRequest.current_trainer),
            selectinload(TrainerChangeRequest.requested_trainer),
        )
        .where(
            TrainerChangeRequest.id == request_id,
            TrainerChangeRequest.owner_admin_id == current_user.id,
        )
    )
    if request is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trainer change request not found.",
        )
    if request.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only pending trainer change requests can be reviewed.",
        )
    if data.decision == "approved":
        if request.member.trainer_id != request.current_trainer_id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The member’s trainer changed after this request was submitted.",
            )
        if (
            request.requested_trainer.deleted_at is not None
            or not request.requested_trainer.is_active
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The requested trainer is no longer active.",
            )
        request.member.trainer_id = request.requested_trainer_id

    request.status = data.decision
    request.open_member_id = None
    request.reviewed_at = datetime.now(timezone.utc)
    commit_or_conflict(db, "Trainer change request could not be reviewed.")
    db.refresh(request)
    return _trainer_change_response(request)


@router.get(
    "/api/v1/member-requests/membership-change/me",
    response_model=list[MembershipPlanChangeRequestResponse],
)
def get_my_membership_change_requests(
    member: Annotated[Member, Depends(get_current_member)],
    db: Annotated[Session, Depends(get_db)],
    limit: int = Query(default=20, ge=1, le=100),
) -> list[MembershipPlanChangeRequestResponse]:
    requests = db.scalars(
        select(MembershipPlanChangeRequest)
        .options(
            selectinload(MembershipPlanChangeRequest.member),
            selectinload(MembershipPlanChangeRequest.active_subscription),
            selectinload(MembershipPlanChangeRequest.requested_plan),
        )
        .where(MembershipPlanChangeRequest.member_id == member.id)
        .order_by(MembershipPlanChangeRequest.created_at.desc())
        .limit(limit)
    ).all()
    return [_plan_change_response(request) for request in requests]


@router.post(
    "/api/v1/member-requests/membership-change/me",
    response_model=MembershipPlanChangeRequestResponse,
    status_code=status.HTTP_201_CREATED,
)
def request_membership_plan_change(
    data: MembershipPlanChangeRequestCreate,
    member: Annotated[Member, Depends(get_current_member)],
    db: Annotated[Session, Depends(get_db)],
) -> MembershipPlanChangeRequestResponse:
    if member.owner_admin_id is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Your gym has not been linked to an admin yet.",
        )

    existing_request = db.scalar(
        select(MembershipPlanChangeRequest).where(
            MembershipPlanChangeRequest.open_member_id == member.id,
        )
    )
    if existing_request is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You already have a plan change request under review.",
        )
    pending_subscription = db.scalar(
        select(MembershipSubscription.id).where(
            MembershipSubscription.open_member_id == member.id,
            MembershipSubscription.status == "pending",
        )
    )
    if pending_subscription is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Your subscription request must be reviewed before changing plans.",
        )

    subscription = db.scalar(
        select(MembershipSubscription)
        .where(
            MembershipSubscription.member_id == member.id,
            MembershipSubscription.status == "active",
        )
        .order_by(
            MembershipSubscription.expires_at.desc(),
            MembershipSubscription.created_at.desc(),
        )
    )
    if (
        subscription is None
        or subscription.expires_at is None
        or subscription.expires_at <= date.today()
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An active membership is required to request a plan change.",
        )

    plan = db.scalar(
        select(MembershipPlan).where(
            MembershipPlan.id == data.requested_plan_id,
            MembershipPlan.owner_admin_id == member.owner_admin_id,
            MembershipPlan.is_active.is_(True),
        )
    )
    if plan is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Available membership plan not found.",
        )
    if plan.id == subscription.plan_id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You already have this membership plan.",
        )

    request = MembershipPlanChangeRequest(
        member_id=member.id,
        owner_admin_id=member.owner_admin_id,
        active_subscription_id=subscription.id,
        requested_plan_id=plan.id,
        open_member_id=member.id,
        member=member,
        active_subscription=subscription,
        requested_plan=plan,
    )
    db.add(request)
    commit_or_conflict(db, "Plan change request could not be submitted.")
    db.refresh(request)
    return _plan_change_response(request)


@router.get(
    "/api/v1/member-requests/membership-change",
    response_model=list[MembershipPlanChangeRequestResponse],
    dependencies=[Depends(require_roles("admin"))],
)
def get_membership_plan_change_requests(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    limit: int = Query(default=100, ge=1, le=100),
) -> list[MembershipPlanChangeRequestResponse]:
    requests = db.scalars(
        select(MembershipPlanChangeRequest)
        .options(
            selectinload(MembershipPlanChangeRequest.member),
            selectinload(MembershipPlanChangeRequest.active_subscription),
            selectinload(MembershipPlanChangeRequest.requested_plan),
        )
        .where(MembershipPlanChangeRequest.owner_admin_id == current_user.id)
        .order_by(MembershipPlanChangeRequest.created_at.desc())
        .limit(limit)
    ).all()
    return [_plan_change_response(request) for request in requests]


@router.post(
    "/api/v1/member-requests/membership-change/{request_id}/review",
    response_model=MembershipPlanChangeRequestResponse,
    dependencies=[Depends(require_roles("admin"))],
)
def review_membership_plan_change_request(
    request_id: uuid.UUID,
    data: MembershipPlanChangeRequestReview,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> MembershipPlanChangeRequestResponse:
    request = db.scalar(
        select(MembershipPlanChangeRequest)
        .options(
            selectinload(MembershipPlanChangeRequest.member),
            selectinload(MembershipPlanChangeRequest.active_subscription),
            selectinload(MembershipPlanChangeRequest.requested_plan),
        )
        .where(
            MembershipPlanChangeRequest.id == request_id,
            MembershipPlanChangeRequest.owner_admin_id == current_user.id,
        )
    )
    if request is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Plan change request not found.",
        )
    if request.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only pending plan change requests can be reviewed.",
        )
    if data.decision == "approved":
        previous = request.active_subscription
        if (
            previous.status != "active"
            or previous.expires_at is None
            or previous.expires_at <= date.today()
            or request.requested_plan.is_active is False
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The current membership or requested plan is no longer active.",
            )

        remaining_days = max(1, (previous.expires_at - date.today()).days)
        previous.status = "cancelled"
        previous.open_member_id = None
        replacement = MembershipSubscription(
            member_id=request.member_id,
            owner_admin_id=request.owner_admin_id,
            plan_id=request.requested_plan_id,
            open_member_id=request.member_id,
            plan_name=request.requested_plan.name,
            duration_days=remaining_days,
            price_inr=request.requested_plan.price_inr,
            status="active",
            activated_at=None,
            expires_at=previous.expires_at,
        )
        db.add(replacement)

    request.status = data.decision
    request.open_member_id = None
    request.reviewed_at = datetime.now(timezone.utc)
    commit_or_conflict(db, "Plan change request could not be reviewed.")
    db.refresh(request)
    return _plan_change_response(request)


@router.get(
    "/api/v1/progress/me",
    response_model=FitnessProgressResponse,
)
def get_my_fitness_progress(
    member: Annotated[Member, Depends(get_current_member)],
    db: Annotated[Session, Depends(get_db)],
    limit: int = Query(default=100, ge=1, le=200),
) -> FitnessProgressResponse:
    goals = db.scalars(
        select(FitnessGoal)
        .where(FitnessGoal.member_id == member.id)
        .order_by(FitnessGoal.created_at.desc())
    ).all()
    entries = db.scalars(
        select(FitnessProgressEntry)
        .where(FitnessProgressEntry.member_id == member.id)
        .order_by(
            FitnessProgressEntry.recorded_on.desc(),
            FitnessProgressEntry.created_at.desc(),
        )
        .limit(limit)
    ).all()
    return FitnessProgressResponse(goals=list(goals), entries=list(entries))


@router.post(
    "/api/v1/progress/me/goals",
    response_model=FitnessGoalResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_fitness_goal(
    data: FitnessGoalCreate,
    member: Annotated[Member, Depends(get_current_member)],
    db: Annotated[Session, Depends(get_db)],
) -> FitnessGoal:
    goal = FitnessGoal(member_id=member.id, **data.model_dump())
    db.add(goal)
    commit_or_conflict(db, "Fitness goal could not be saved.")
    db.refresh(goal)
    return goal


@router.patch(
    "/api/v1/progress/me/goals/{goal_id}",
    response_model=FitnessGoalResponse,
)
def update_fitness_goal_status(
    goal_id: uuid.UUID,
    data: FitnessGoalStatusUpdate,
    member: Annotated[Member, Depends(get_current_member)],
    db: Annotated[Session, Depends(get_db)],
) -> FitnessGoal:
    goal = db.scalar(
        select(FitnessGoal).where(
            FitnessGoal.id == goal_id,
            FitnessGoal.member_id == member.id,
        )
    )
    if goal is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Fitness goal not found.",
        )
    goal.status = data.status
    commit_or_conflict(db, "Fitness goal could not be updated.")
    db.refresh(goal)
    return goal


@router.post(
    "/api/v1/progress/me/entries",
    response_model=FitnessProgressEntryResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_fitness_progress_entry(
    data: FitnessProgressEntryCreate,
    member: Annotated[Member, Depends(get_current_member)],
    db: Annotated[Session, Depends(get_db)],
) -> FitnessProgressEntry:
    existing = db.scalar(
        select(FitnessProgressEntry.id).where(
            FitnessProgressEntry.member_id == member.id,
            FitnessProgressEntry.metric == data.metric,
            FitnessProgressEntry.recorded_on == data.recorded_on,
        )
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already logged this measurement for that date.",
        )
    entry = FitnessProgressEntry(member_id=member.id, **data.model_dump())
    db.add(entry)
    commit_or_conflict(db, "Progress entry could not be saved.")
    db.refresh(entry)
    return entry
