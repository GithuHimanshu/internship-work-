from typing import Literal, Optional
from typing import Annotated
from fastapi import APIRouter, Query, Depends
from pydantic import BaseModel
from sqlalchemy import or_, select
from core.dependencies import require_permissions
from models.member_model import Member
from models.trainer_model import Trainer
from models.user_model import User
from sqlalchemy.orm import Session
from database.database import get_db
router = APIRouter(prefix="/api/v1/search", tags=["Search"])


class SearchResult(BaseModel):
    type: Literal["member", "trainer"]
    id: str
    full_name: str
    phone: str
    email: Optional[str]
    is_active: bool


def _escape_like(text: str) -> str:

    return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _search(db, model, kind: str, q: str, limit: int) -> list[dict]:
    pattern = f"%{_escape_like(q)}%"
    stmt = (
        select(model)
        .where(or_(
            model.full_name.ilike(pattern, escape="\\"),
            model.phone.ilike(pattern, escape="\\"),
            model.email.ilike(pattern, escape="\\"),
        ))
        .order_by(model.full_name)
        .limit(limit)
    )
    return [
        {
            "type": kind,
            "id": str(row.id),
            "full_name": row.full_name,
            "phone": row.phone,
            "email": row.email,
            "is_active": row.is_active,
        }
        for row in db.scalars(stmt).all()
    ]


@router.get("/", response_model=list[SearchResult],
            summary="Search members and trainers by name, phone or email (admin only)")
def search_people(
    db: Annotated[Session, Depends(get_db)],
    _: Annotated[User, Depends(require_permissions("members:read:any"))],
    q: str = Query(min_length=2, max_length=50,
                   description="Name, phone ya email ka koi bhi hissa"),
    type: Literal["all", "member", "trainer"] = "all",
    limit: int = Query(
        20, ge=1, le=50, description="Har type ke liye maximum results"),
):
    q = q.strip()
    results: list[dict] = []
    if type in ("all", "member"):
        results += _search(db, Member, "member", q, limit)
    if type in ("all", "trainer"):
        results += _search(db, Trainer, "trainer", q, limit)
    return results
