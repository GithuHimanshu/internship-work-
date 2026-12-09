import uuid
from datetime import date, datetime
from typing import Annotated, Optional

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    SecretStr,
    StringConstraints,
    field_validator,
    model_validator,
)

from schemas.common import MemberName, PhoneNumber, normalize_email

Specialization = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=2,
        max_length=100,
        pattern=r"^[\p{L}]+(?:[ \u{2019}'.&/+-]+[\p{L}]+)*$",
    ),
]


class TrainerCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: MemberName
    phone: PhoneNumber
    email: EmailStr
    password: SecretStr = Field(min_length=8, max_length=128)
    specialization: Specialization
    experience_years: int = Field(default=0, ge=0, le=80)
    gender: Optional[Annotated[str, StringConstraints(strip_whitespace=True, max_length=10)]] = None
    date_of_birth: Optional[date] = None
    emergency_contact: Optional[PhoneNumber] = None

    @field_validator("email", mode="before")
    @classmethod
    def normalize_trainer_email(cls, value: object) -> object:
        return normalize_email(value)

    @field_validator("date_of_birth")
    @classmethod
    def birth_date_must_not_be_in_future(cls, value: Optional[date]) -> Optional[date]:
        if value is not None and value > date.today():
            raise ValueError("Date of birth cannot be in the future.")
        return value


class TrainerUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: Optional[MemberName] = None
    phone: Optional[PhoneNumber] = None
    email: Optional[EmailStr] = None
    specialization: Optional[Specialization] = None
    experience_years: Optional[int] = Field(default=None, ge=0, le=80)
    gender: Optional[Annotated[str, StringConstraints(strip_whitespace=True, max_length=10)]] = None
    date_of_birth: Optional[date] = None
    emergency_contact: Optional[PhoneNumber] = None
    is_active: Optional[bool] = None

    @field_validator("email", mode="before")
    @classmethod
    def normalize_trainer_email(cls, value: object) -> object:
        return normalize_email(value)

    @field_validator("date_of_birth")
    @classmethod
    def birth_date_must_not_be_in_future(cls, value: Optional[date]) -> Optional[date]:
        if value is not None and value > date.today():
            raise ValueError("Date of birth cannot be in the future.")
        return value

    @model_validator(mode="after")
    def update_must_include_a_field(self) -> "TrainerUpdate":
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided.")
        return self


class TrainerSelfUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: Optional[MemberName] = None
    phone: Optional[PhoneNumber] = None
    specialization: Optional[Specialization] = None
    experience_years: Optional[int] = Field(default=None, ge=0, le=80)
    gender: Optional[Annotated[str, StringConstraints(strip_whitespace=True, max_length=10)]] = None
    date_of_birth: Optional[date] = None
    emergency_contact: Optional[PhoneNumber] = None

    @field_validator("date_of_birth")
    @classmethod
    def birth_date_must_not_be_in_future(cls, value: Optional[date]) -> Optional[date]:
        if value is not None and value > date.today():
            raise ValueError("Date of birth cannot be in the future.")
        return value

    @model_validator(mode="after")
    def update_must_include_a_field(self) -> "TrainerSelfUpdate":
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided.")
        return self


class TrainerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    phone: str
    email: Optional[EmailStr]
    specialization: str
    experience_years: int
    gender: Optional[str]
    date_of_birth: Optional[date]
    emergency_contact: Optional[str]
    joining_date: date
    is_active: bool
    deleted_at: Optional[datetime]


class TrainerListResponse(BaseModel):
    message: str
    data: list[TrainerResponse]
    total_count: int


class AssignTrainerRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    trainer_id: uuid.UUID


class AssignTrainerResponse(BaseModel):
    message: str
    member_id: uuid.UUID
    trainer_id: uuid.UUID


class TrainerMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    phone: str
    email: Optional[str] = None
    is_active: bool
    joined_at: date


class TrainerMembersResponse(BaseModel):
    total_members: int
    members: list[TrainerMemberResponse]


class TrainerMemberCountResponse(BaseModel):
    trainer_id: uuid.UUID
    total_members: int
