from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    ACCESS_TOKEN_SECRET: str = Field(min_length=32)
    ACCESS_TOKEN_EXPIRY: int = Field(default=30, gt=0, le=1440)
    REFRESH_TOKEN_SECRET: str = Field(min_length=32)
    REFRESH_TOKEN_EXPIRY: int = Field(default=1, gt=0, le=90)
    ALGORITHM: Literal["HS256"] = "HS256"
    COOKIE_SECURE: bool = False
    COOKIE_SAMESITE: Literal["lax", "strict", "none"] = "lax"
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"
    DATABASE_URL: str | None = None
    DB_USER: str
    DB_PASSWORD: str
    DB_HOST: str
    DB_PORT: int
    DB_NAME: str
    DB_SSLMODE: str = ""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origins(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.CORS_ORIGINS.split(",")
            if origin.strip()
        ]


settings = Settings()
