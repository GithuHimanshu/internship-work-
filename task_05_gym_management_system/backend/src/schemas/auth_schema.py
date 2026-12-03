import uuid
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, SecretStr
from pydantic import field_validator

from schemas.common import MemberName, PhoneNumber, normalize_email


class RegisterRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: MemberName
    phone: PhoneNumber
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_signup_email(cls, value: object) -> object:
        return normalize_email(value)


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email", mode="before")
    @classmethod
    def normalize_login_email(cls, value: object) -> object:
        return normalize_email(value)


class ProvisionProfileAccountRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    password: SecretStr | None = Field(default=None, min_length=8, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    email: EmailStr
    role: Literal["admin", "trainer", "member"]
    is_active: bool


class RegistrationResponse(BaseModel):
    user: UserResponse
    member_id: uuid.UUID
