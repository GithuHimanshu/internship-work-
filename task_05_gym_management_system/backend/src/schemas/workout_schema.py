import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from typing import Annotated

ExerciseName = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=100),
]
DayLabel = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=60),
]
RepetitionTarget = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=30),
]


class WorkoutExerciseInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    day_label: DayLabel
    name: ExerciseName
    sets: int = Field(ge=1, le=30)
    reps: RepetitionTarget
    rest_seconds: Optional[int] = Field(default=None, ge=0, le=1800)
    notes: Optional[Annotated[str, StringConstraints(strip_whitespace=True, max_length=300)]] = None


class WorkoutPlanUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Annotated[
        str,
        StringConstraints(strip_whitespace=True, min_length=2, max_length=100),
    ]
    notes: Optional[Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)]] = None
    exercises: list[WorkoutExerciseInput] = Field(min_length=1, max_length=50)


class WorkoutExerciseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    day_label: str
    name: str
    sets: int
    reps: str
    rest_seconds: Optional[int]
    notes: Optional[str]


class WorkoutPlanResponse(BaseModel):
    id: uuid.UUID
    member_id: uuid.UUID
    member_name: str
    trainer_id: uuid.UUID
    trainer_name: str
    title: str
    notes: Optional[str]
    exercises: list[WorkoutExerciseResponse]
    created_at: datetime
    updated_at: datetime


class WorkoutPlanHistoryExerciseResponse(BaseModel):
    day_label: str
    name: str
    sets: int
    reps: str
    rest_seconds: Optional[int]
    notes: Optional[str]


class WorkoutPlanHistoryResponse(BaseModel):
    id: uuid.UUID
    workout_plan_id: uuid.UUID
    member_id: uuid.UUID
    trainer_id: uuid.UUID
    trainer_name: str
    title: str
    notes: Optional[str]
    exercises: list[WorkoutPlanHistoryExerciseResponse]
    saved_at: datetime


class ChatMessageCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    body: Annotated[
        str,
        StringConstraints(strip_whitespace=True, min_length=1, max_length=2000),
    ]


class ChatMessageResponse(BaseModel):
    id: uuid.UUID
    sender_role: str
    sender_name: str
    body: str
    created_at: datetime


class ChatConversationResponse(BaseModel):
    member_id: uuid.UUID
    member_name: str
    trainer_id: Optional[uuid.UUID]
    trainer_name: Optional[str]
    messages: list[ChatMessageResponse]
