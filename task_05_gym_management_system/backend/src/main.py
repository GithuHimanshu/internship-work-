from typing import Annotated

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from core.config import settings
from core.dependencies import require_permissions
from database.database import get_db
from models.user_model import User
from routers import (
    auth_router,
    chat_router,
    member_router,
    member_feature_router,
    membership_router,
    search_router,
    trainer_router,
    workout_router,
)

app = FastAPI(
    title="Gym Management System",
    description="A simple Gym Management System API built with FastAPI.",
    version="1.0.0",
)

app.include_router(auth_router.router)
app.include_router(chat_router.router)
app.include_router(member_router.router)
app.include_router(member_feature_router.router)
app.include_router(membership_router.router)
app.include_router(search_router.router)
app.include_router(trainer_router.router)
app.include_router(workout_router.router)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/")
def home() -> dict[str, str]:
    return {
        "message": "Welcome to Gym",
        "application": "Gym Management System",
        "status": "Running",
    }


@app.get(
    "/api/v1/db-test",
    dependencies=[Depends(require_permissions("system:database:read"))],
)
def db_test(
    db: Annotated[Session, Depends(get_db)],
) -> dict[str, str | None]:
    result = db.execute(
        text("select current_database() as database_name, current_user;")
    ).first()
    if result is None:
        return {"database": None, "user": None}
    return {
        "database": result.database_name,
        "user": result.current_user,
    }
