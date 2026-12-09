import uuid
from datetime import date, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from core.dependencies import get_current_member, get_current_user, require_roles
from database.database import get_db
from models.membership_model import MembershipPlan, MembershipSubscription
from models.member_feature_model import MembershipPlanChangeRequest
from models.member_model import Member
from models.user_model import User
from schemas.membership_schema import (
    MembershipPlanCreate,
    MembershipPlanResponse,
    MembershipPlanUpdate,
    MembershipSubscriptionCreate,
    MembershipSubscriptionListResponse,
    MembershipSubscriptionResponse,
    MembershipSubscriptionReview,
)
from services.database import commit_or_conflict

router = APIRouter(
    prefix="/api/v1/membership",
    tags=["Membership"],
    dependencies=[Depends(require_roles("admin", "member"))],
)


def _subscription_response(
    subscription: MembershipSubscription,
) -> MembershipSubscriptionResponse:
    return MembershipSubscriptionResponse(
        id=subscription.id,
        member_id=subscription.member_id,
        member_name=subscription.member.full_name,
        plan_id=subscription.plan_id,
        renewal_of_subscription_id=subscription.renewal_of_subscription_id,
        plan_name=subscription.plan_name,
        duration_days=subscription.duration_days,
        price_inr=subscription.price_inr,
        status=subscription.status,
        created_at=subscription.created_at,
        activated_at=subscription.activated_at,
        expires_at=subscription.expires_at,
    )


def _expire_if_due(subscription: MembershipSubscription) -> bool:
    if (
        subscription.status == "active"
        and subscription.expires_at is not None
        and subscription.expires_at <= date.today()
    ):
        subscription.status = "expired"
        subscription.open_member_id = None
        return True
    return False


@router.get("/plans", response_model=list[MembershipPlanResponse])
def get_plans(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    include_inactive: bool = Query(default=False),
) -> list[MembershipPlan]:
    if current_user.role == "admin":
        owner_admin_id = current_user.id
    else:
        member = get_current_member(current_user, db)
        if member.owner_admin_id is None:
            return []
        owner_admin_id = member.owner_admin_id
        include_inactive = False

    query = select(MembershipPlan).where(
        MembershipPlan.owner_admin_id == owner_admin_id,
    )
    if not include_inactive:
        query = query.where(MembershipPlan.is_active.is_(True))
    return list(
        db.scalars(query.order_by(MembershipPlan.created_at.desc())).all()
    )


@router.post(
    "/plans",
    response_model=MembershipPlanResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles("admin"))],
)
def create_plan(
    data: MembershipPlanCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> MembershipPlan:
    plan = MembershipPlan(
        **data.model_dump(),
        owner_admin_id=current_user.id,
    )
    db.add(plan)
    commit_or_conflict(db)
    db.refresh(plan)
    return plan


@router.patch(
    "/plans/{plan_id}",
    response_model=MembershipPlanResponse,
    dependencies=[Depends(require_roles("admin"))],
)
def update_plan(
    plan_id: uuid.UUID,
    data: MembershipPlanUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> MembershipPlan:
    plan = db.get(MembershipPlan, plan_id)
    if plan is None or plan.owner_admin_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Membership plan not found.",
        )
    changes = data.model_dump(exclude_unset=True)
    if not changes:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="At least one field must be provided.",
        )
    for field, value in changes.items():
        setattr(plan, field, value)
    commit_or_conflict(db)
    db.refresh(plan)
    return plan


@router.get("/subscriptions/me", response_model=MembershipSubscriptionListResponse)
def get_my_subscriptions(
    member: Annotated[Member, Depends(get_current_member)],
    db: Annotated[Session, Depends(get_db)],
    limit: int = Query(default=100, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> MembershipSubscriptionListResponse:
    subscriptions = list(
        db.scalars(
            select(MembershipSubscription)
            .options(selectinload(MembershipSubscription.member))
            .where(MembershipSubscription.member_id == member.id)
            .order_by(MembershipSubscription.created_at.desc())
            .limit(limit)
            .offset(offset)
        ).all()
    )
    changed = False
    for subscription in subscriptions:
        changed = _expire_if_due(subscription) or changed
    if changed:
        commit_or_conflict(db)
    return MembershipSubscriptionListResponse(
        subscriptions=[
            _subscription_response(subscription) for subscription in subscriptions
        ]
    )


@router.post(
    "/subscriptions/me",
    response_model=MembershipSubscriptionResponse,
    status_code=status.HTTP_201_CREATED,
)
def request_subscription(
    data: MembershipSubscriptionCreate,
    member: Annotated[Member, Depends(get_current_member)],
    db: Annotated[Session, Depends(get_db)],
) -> MembershipSubscriptionResponse:
    if member.owner_admin_id is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Your gym has not been linked to an admin yet.",
        )
    plan = db.scalar(
        select(MembershipPlan).where(
            MembershipPlan.id == data.plan_id,
            MembershipPlan.owner_admin_id == member.owner_admin_id,
            MembershipPlan.is_active.is_(True),
        )
    )
    if plan is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Membership plan not found.",
        )

    pending_plan_change = db.scalar(
        select(MembershipPlanChangeRequest.id).where(
            MembershipPlanChangeRequest.open_member_id == member.id,
        )
    )
    if pending_plan_change is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You already have a plan change request under review.",
        )

    open_subscription = db.scalar(
        select(MembershipSubscription)
        .options(selectinload(MembershipSubscription.member))
        .where(MembershipSubscription.open_member_id == member.id)
    )
    if open_subscription is not None:
        if open_subscription.status == "pending":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="You already have a pending or active subscription.",
            )
        if _expire_if_due(open_subscription):
            commit_or_conflict(db)
        elif open_subscription.status != "active":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="You already have a pending or active subscription.",
            )

    active_subscription = db.scalar(
        select(MembershipSubscription)
        .where(
            MembershipSubscription.member_id == member.id,
            MembershipSubscription.status == "active",
        )
        .order_by(MembershipSubscription.created_at.desc())
    )
    renewal_of_subscription_id = None
    if active_subscription is not None:
        if active_subscription.plan_id != plan.id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Use a plan change request to switch your active membership.",
            )
        renewal_of_subscription_id = active_subscription.id
        active_subscription.open_member_id = None

    subscription = MembershipSubscription(
        member_id=member.id,
        owner_admin_id=member.owner_admin_id,
        plan_id=plan.id,
        renewal_of_subscription_id=renewal_of_subscription_id,
        open_member_id=member.id,
        plan_name=plan.name,
        duration_days=plan.duration_days,
        price_inr=plan.price_inr,
        status="pending",
    )
    db.add(subscription)
    commit_or_conflict(
        db,
        "You already have a pending or active subscription.",
    )
    db.refresh(subscription)
    subscription.member = member
    return _subscription_response(subscription)


@router.post(
    "/subscriptions/{subscription_id}/review",
    response_model=MembershipSubscriptionResponse,
    dependencies=[Depends(require_roles("admin"))],
)
def review_subscription(
    subscription_id: uuid.UUID,
    data: MembershipSubscriptionReview,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> MembershipSubscriptionResponse:
    subscription = db.scalar(
        select(MembershipSubscription)
        .options(selectinload(MembershipSubscription.member))
        .where(
            MembershipSubscription.id == subscription_id,
            MembershipSubscription.owner_admin_id == current_user.id,
        )
    )
    if subscription is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subscription not found.",
        )
    if subscription.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only pending subscriptions can be reviewed.",
        )

    subscription.status = data.decision
    if data.decision == "active":
        renewal = (
            db.get(
                MembershipSubscription,
                subscription.renewal_of_subscription_id,
            )
            if subscription.renewal_of_subscription_id
            else None
        )
        if renewal is not None and renewal.status == "active":
            if renewal.member_id != subscription.member_id:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="The renewal is not linked to the active member subscription.",
                )
            if renewal.expires_at is not None and renewal.expires_at > date.today():
                activation_date = date.today()
                subscription.expires_at = renewal.expires_at + timedelta(
                    days=subscription.duration_days
                )
                renewal.open_member_id = None
            else:
                renewal.status = "expired"
                renewal.open_member_id = None
                activation_date = date.today()
                subscription.expires_at = activation_date + timedelta(
                    days=subscription.duration_days
                )
        else:
            activation_date = date.today()
            subscription.expires_at = activation_date + timedelta(
                days=subscription.duration_days
            )
        subscription.activated_at = activation_date
    else:
        subscription.open_member_id = None
        if subscription.renewal_of_subscription_id:
            renewal = db.get(
                MembershipSubscription,
                subscription.renewal_of_subscription_id,
            )
            if (
                renewal is not None
                and renewal.status == "active"
                and renewal.expires_at is not None
                and renewal.expires_at > date.today()
            ):
                renewal.open_member_id = subscription.member_id
    commit_or_conflict(db)
    return _subscription_response(subscription)


@router.post(
    "/subscriptions/me/{subscription_id}/cancel",
    response_model=MembershipSubscriptionResponse,
)
def cancel_my_subscription(
    subscription_id: uuid.UUID,
    member: Annotated[Member, Depends(get_current_member)],
    db: Annotated[Session, Depends(get_db)],
) -> MembershipSubscriptionResponse:
    subscription = db.scalar(
        select(MembershipSubscription)
        .options(selectinload(MembershipSubscription.member))
        .where(
            MembershipSubscription.id == subscription_id,
            MembershipSubscription.member_id == member.id,
        )
    )
    if subscription is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subscription not found.",
        )
    if subscription.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only pending subscription requests can be cancelled.",
        )
    subscription.status = "cancelled"
    subscription.open_member_id = None
    if subscription.renewal_of_subscription_id:
        renewal = db.get(
            MembershipSubscription,
            subscription.renewal_of_subscription_id,
        )
        if (
            renewal is not None
            and renewal.status == "active"
            and renewal.expires_at is not None
            and renewal.expires_at > date.today()
        ):
            renewal.open_member_id = member.id
    commit_or_conflict(db)
    return _subscription_response(subscription)


@router.get(
    "/subscriptions",
    response_model=MembershipSubscriptionListResponse,
    dependencies=[Depends(require_roles("admin"))],
)
def get_subscriptions(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> MembershipSubscriptionListResponse:
    subscriptions = list(
        db.scalars(
            select(MembershipSubscription)
            .options(selectinload(MembershipSubscription.member))
            .where(MembershipSubscription.owner_admin_id == current_user.id)
            .order_by(MembershipSubscription.created_at.desc())
            .limit(limit)
            .offset(offset)
        ).all()
    )
    changed = False
    for subscription in subscriptions:
        changed = _expire_if_due(subscription) or changed
    if changed:
        commit_or_conflict(db)
    return MembershipSubscriptionListResponse(
        subscriptions=[
            _subscription_response(subscription) for subscription in subscriptions
        ]
    )
