import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from typing import Annotated


PlanName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=100)]
PlanDescription = Annotated[str, StringConstraints(strip_whitespace=True, max_length=1000)]


class MembershipPlanCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: PlanName
    duration_days: int = Field(ge=1, le=3650)
    price_inr: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    description: Optional[PlanDescription] = None


class MembershipPlanUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: Optional[PlanName] = None
    duration_days: Optional[int] = Field(default=None, ge=1, le=3650)
    price_inr: Optional[Decimal] = Field(default=None, ge=0, max_digits=10, decimal_places=2)
    description: Optional[PlanDescription] = None
    is_active: Optional[bool] = None


class MembershipPlanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    duration_days: int
    price_inr: Decimal
    description: Optional[str]
    is_active: bool
    created_at: datetime
    updated_at: datetime


class MembershipSubscriptionCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    plan_id: uuid.UUID


class MembershipSubscriptionReview(BaseModel):
    model_config = ConfigDict(extra="forbid")

    decision: Literal["active", "rejected"]


class MembershipSubscriptionResponse(BaseModel):
    id: uuid.UUID
    member_id: uuid.UUID
    member_name: str
    plan_id: uuid.UUID
    renewal_of_subscription_id: Optional[uuid.UUID]
    plan_name: str
    duration_days: int
    price_inr: Decimal
    status: Literal["pending", "active", "rejected", "cancelled", "expired"]
    created_at: datetime
    activated_at: Optional[date]
    expires_at: Optional[date]


class MembershipSubscriptionListResponse(BaseModel):
    subscriptions: list[MembershipSubscriptionResponse]
