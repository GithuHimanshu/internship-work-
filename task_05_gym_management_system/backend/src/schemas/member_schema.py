import uuid
from datetime import date, datetime
from typing import Annotated, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, StringConstraints
from pydantic import field_validator, model_validator

from schemas.common import MemberName, PhoneNumber, ProfileText, normalize_email


class MemberCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    full_name: MemberName
    phone: PhoneNumber
    email: Optional[EmailStr] = None
    gender: Optional[Annotated[str, StringConstraints(strip_whitespace=True, max_length=10)]] = None
    date_of_birth: Optional[date] = None
    address: Optional[ProfileText] = None
    emergency_contact: Optional[PhoneNumber] = None
    trainer_id: Optional[uuid.UUID] = None

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return normalize_email(value)

    @field_validator("date_of_birth")
    @classmethod
    def birth_date_must_not_be_in_future(cls, value: Optional[date]) -> Optional[date]:
        if value is not None and value > date.today():
            raise ValueError("Date of birth cannot be in the future.")
        return value


class MemberUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    full_name: Optional[MemberName] = None
    phone: Optional[PhoneNumber] = None
    email: Optional[EmailStr] = None
    gender: Optional[Annotated[str, StringConstraints(strip_whitespace=True, max_length=10)]] = None
    date_of_birth: Optional[date] = None
    address: Optional[ProfileText] = None
    emergency_contact: Optional[PhoneNumber] = None
    trainer_id: Optional[uuid.UUID] = None
    is_active: Optional[bool] = None

    @field_validator("email", mode="before")
    @classmethod
    def normalize_email(cls, value: object) -> object:
        return normalize_email(value)

    @field_validator("date_of_birth")
    @classmethod
    def birth_date_must_not_be_in_future(cls, value: Optional[date]) -> Optional[date]:
        if value is not None and value > date.today():
            raise ValueError("Date of birth cannot be in the future.")
        return value

    @model_validator(mode="after")
    def update_must_include_a_field(self) -> "MemberUpdate":
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided.")
        return self


class MemberSelfUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    full_name: Optional[MemberName] = None
    phone: Optional[PhoneNumber] = None
    gender: Optional[Annotated[str, StringConstraints(strip_whitespace=True, max_length=10)]] = None
    date_of_birth: Optional[date] = None
    address: Optional[ProfileText] = None
    emergency_contact: Optional[PhoneNumber] = None

    @field_validator("date_of_birth")
    @classmethod
    def birth_date_must_not_be_in_future(cls, value: Optional[date]) -> Optional[date]:
        if value is not None and value > date.today():
            raise ValueError("Date of birth cannot be in the future.")
        return value

    @model_validator(mode="after")
    def update_must_include_a_field(self) -> "MemberSelfUpdate":
        if not self.model_fields_set:
            raise ValueError("At least one field must be provided.")
        return self


class TrainerSimple(BaseModel):
    id: uuid.UUID
    full_name: str
    phone: str
    email: Optional[EmailStr]
    specialization: str
    experience_years: int

    model_config = ConfigDict(from_attributes=True)


class MemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    phone: str
    email: Optional[EmailStr]
    gender: Optional[str]
    date_of_birth: Optional[date]
    address: Optional[str]
    emergency_contact: Optional[str]
    joined_at: date
    is_active: bool
    deleted_at: Optional[datetime]
    trainer_id: Optional[uuid.UUID]
    trainer: Optional[TrainerSimple]


class MemberListResponse(BaseModel):
    message: str
    data: list[MemberResponse]


class AssignTrainerRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    trainer_id: Optional[uuid.UUID] = None
