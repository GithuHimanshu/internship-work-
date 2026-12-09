import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal, Optional

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)

FitnessMetric = Literal["weight_kg", "waist_cm", "body_fat_percent"]
FitnessGoalStatus = Literal["active", "completed", "archived"]

FITNESS_METRIC_LIMITS = {
    "weight_kg": Decimal("500"),
    "waist_cm": Decimal("300"),
    "body_fat_percent": Decimal("100"),
}


class WorkoutCompletionCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    day_label: Annotated[str, StringConstraints(min_length=1, max_length=60)]


class WorkoutCompletionResponse(BaseModel):
    id: uuid.UUID
    plan_id: uuid.UUID
    plan_title: str
    day_label: str
    completion_date: date
    completed_at: datetime


class FitnessGoalCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    title: Annotated[str, StringConstraints(min_length=2, max_length=100)]
    metric: FitnessMetric
    target_value: Decimal = Field(gt=0, max_digits=8, decimal_places=2)
    target_direction: Literal["at_most", "at_least"]
    target_date: Optional[date] = None

    @model_validator(mode="after")
    def target_matches_metric(self) -> "FitnessGoalCreate":
        if self.target_value > FITNESS_METRIC_LIMITS[self.metric]:
            raise ValueError("Target value is outside the supported range for this metric.")
        return self


class FitnessGoalStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: FitnessGoalStatus


class FitnessGoalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    metric: FitnessMetric
    target_value: Decimal
    target_direction: Literal["at_most", "at_least"]
    target_date: Optional[date]
    status: FitnessGoalStatus
    created_at: datetime


class FitnessProgressEntryCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    metric: FitnessMetric
    value: Decimal = Field(gt=0, le=1000, max_digits=8, decimal_places=2)
    recorded_on: date = Field(default_factory=date.today)
    note: Optional[Annotated[str, StringConstraints(max_length=300)]] = None

    @model_validator(mode="after")
    def value_matches_metric(self) -> "FitnessProgressEntryCreate":
        if self.value > FITNESS_METRIC_LIMITS[self.metric]:
            raise ValueError("Measurement is outside the supported range for this metric.")
        return self


class FitnessProgressEntryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    metric: FitnessMetric
    value: Decimal
    recorded_on: date
    note: Optional[str]
    created_at: datetime


class FitnessProgressResponse(BaseModel):
    goals: list[FitnessGoalResponse]
    entries: list[FitnessProgressEntryResponse]


class TrainerChangeRequestCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    requested_trainer_id: uuid.UUID
    message: Optional[Annotated[str, StringConstraints(max_length=500)]] = None


class TrainerChangeRequestReview(BaseModel):
    model_config = ConfigDict(extra="forbid")

    decision: Literal["approved", "rejected"]


class TrainerChangeRequestResponse(BaseModel):
    id: uuid.UUID
    member_id: uuid.UUID
    member_name: str
    current_trainer_id: Optional[uuid.UUID]
    current_trainer_name: Optional[str]
    requested_trainer_id: uuid.UUID
    requested_trainer_name: str
    message: Optional[str]
    status: Literal["pending", "approved", "rejected"]
    created_at: datetime
    reviewed_at: Optional[datetime]


class MembershipPlanChangeRequestCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    requested_plan_id: uuid.UUID


class MembershipPlanChangeRequestReview(BaseModel):
    model_config = ConfigDict(extra="forbid")

    decision: Literal["approved", "rejected"]


class MembershipPlanChangeRequestResponse(BaseModel):
    id: uuid.UUID
    member_id: uuid.UUID
    member_name: str
    active_subscription_id: uuid.UUID
    current_plan_name: str
    requested_plan_id: uuid.UUID
    requested_plan_name: str
    requested_price_inr: Decimal
    status: Literal["pending", "approved", "rejected"]
    created_at: datetime
    reviewed_at: Optional[datetime]
