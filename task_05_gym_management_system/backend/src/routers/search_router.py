import uuid
from typing import Literal, Optional
from typing import Annotated
from fastapi import APIRouter, Query, Depends
from pydantic import BaseModel
from sqlalchemy import func, or_, select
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
    specialization: Optional[str] = None
    experience_years: Optional[int] = None


def _escape_like(text: str) -> str:

    return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _search(
    db,
    model,
    kind: str,
    q: str,
    limit: int,
    owner_admin_id: uuid.UUID,
    offset: int = 0,
    active_only: bool = False,
    prefix_only: bool = False,
) -> list[dict]:
    escaped_query = _escape_like(q)
    pattern = (
        f"{escaped_query.lower()}%"
        if prefix_only
        else f"%{escaped_query}%"
    )
    filters = [model.deleted_at.is_(None)]
    filters.append(model.owner_admin_id == owner_admin_id)
    if active_only:
        filters.append(model.is_active.is_(True))

    stmt = (
        select(model)
        .where(
            *filters,
            or_(
                *(
                    func.lower(field).like(pattern, escape="\\")
                    if prefix_only
                    else field.ilike(pattern, escape="\\")
                    for field in (model.full_name, model.phone, model.email)
                ),
            ),
        )
        .order_by(model.full_name)
        .offset(offset)
        .limit(limit)
    )
    results = []
    for row in db.scalars(stmt).all():
        result = {
            "type": kind,
            "id": str(row.id),
            "full_name": row.full_name,
            "phone": row.phone,
            "email": row.email,
            "is_active": row.is_active,
        }
        if kind == "trainer":
            result["specialization"] = row.specialization
            result["experience_years"] = row.experience_years
        results.append(result)
    return results


@router.get("/", response_model=list[SearchResult],
            summary="Search members and trainers by name, phone or email (admin only)")
def search_people(
    db: Annotated[Session, Depends(get_db)],
    current_user: Annotated[User, Depends(require_permissions("members:read:any"))],
    q: str = Query(min_length=2, max_length=50,
                   description="Name, phone ya email ka koi bhi hissa"),
    type: Literal["all", "member", "trainer"] = "all",
    active_only: bool = Query(
        False, description="Only include active profiles"),
    prefix_only: bool = Query(
        False, description="Match from the beginning of a field"),
    limit: int = Query(
        20, ge=1, le=50, description="Maximum results per type"),
    offset: int = Query(0, ge=0, description="Results offset per type"),
):
    q = q.strip()
    results: list[dict] = []
    if type in ("all", "member"):
        results += _search(
            db,
            Member,
            "member",
            q,
            limit,
            current_user.id,
            offset,
            active_only,
            prefix_only,
        )
    if type in ("all", "trainer"):
        results += _search(
            db,
            Trainer,
            "trainer",
            q,
            limit,
            current_user.id,
            offset,
            active_only,
            prefix_only,
        )
    return results
