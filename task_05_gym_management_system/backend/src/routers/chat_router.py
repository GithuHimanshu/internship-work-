import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from core.dependencies import (
    get_current_member,
    get_current_trainer,
    get_current_user,
    require_roles,
)
from database.database import get_db
from models.member_model import Member
from models.trainer_model import Trainer
from models.user_model import User
from models.workout_model import ChatMessage
from schemas.workout_schema import (
    ChatConversationResponse,
    ChatMessageCreate,
    ChatMessageResponse,
)
from services.database import commit_or_conflict

router = APIRouter(
    prefix="/api/v1/chat",
    tags=["Member-trainer chat"],
    dependencies=[Depends(require_roles("trainer", "member"))],
)
MESSAGE_LIMIT = 100


def _conversation_messages(
    member: Member,
    trainer: Trainer,
    db: Session,
) -> list[ChatMessage]:
    messages = list(
        db.scalars(
            select(ChatMessage)
            .where(
                ChatMessage.member_id == member.id,
                ChatMessage.trainer_id == trainer.id,
                ChatMessage.owner_admin_id == member.owner_admin_id,
            )
            .order_by(ChatMessage.created_at.desc(), ChatMessage.id.desc())
            .limit(MESSAGE_LIMIT)
        ).all()
    )
    messages.reverse()
    return messages


def _conversation_response(
    member: Member,
    trainer: Trainer | None,
    messages: list[ChatMessage],
) -> ChatConversationResponse:
    return ChatConversationResponse(
        member_id=member.id,
        member_name=member.full_name,
        trainer_id=trainer.id if trainer else None,
        trainer_name=trainer.full_name if trainer else None,
        messages=[
            ChatMessageResponse(
                id=message.id,
                sender_role="member" if message.sender_user_id == member.user_id else "trainer",
                sender_name=(
                    member.full_name
                    if message.sender_user_id == member.user_id
                    else trainer.full_name
                    if trainer is not None
                    else "Trainer"
                ),
                body=message.body,
                created_at=message.created_at,
            )
            for message in messages
        ],
    )


def _current_assigned_trainer(member: Member, db: Session) -> Trainer | None:
    if member.trainer_id is None or member.owner_admin_id is None:
        return None
    return db.scalar(
        select(Trainer).where(
            Trainer.id == member.trainer_id,
            Trainer.owner_admin_id == member.owner_admin_id,
            Trainer.deleted_at.is_(None),
            Trainer.is_active.is_(True),
        )
    )


def _assigned_member(
    trainer: Trainer,
    member_id: uuid.UUID,
    db: Session,
) -> Member:
    member = db.scalar(
        select(Member).where(
            Member.id == member_id,
            Member.trainer_id == trainer.id,
            Member.owner_admin_id == trainer.owner_admin_id,
            Member.deleted_at.is_(None),
            Member.is_active.is_(True),
        )
    )
    if member is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assigned member not found.",
        )
    return member


def _message_response(
    message: ChatMessage,
    member: Member,
    trainer: Trainer,
    sender: User,
) -> ChatMessageResponse:
    sender_is_member = sender.id == member.user_id
    return ChatMessageResponse(
        id=message.id,
        sender_role="member" if sender_is_member else "trainer",
        sender_name=member.full_name if sender_is_member else trainer.full_name,
        body=message.body,
        created_at=message.created_at,
    )


@router.get("/me", response_model=ChatConversationResponse)
def get_my_chat(
    member: Annotated[Member, Depends(get_current_member)],
    db: Annotated[Session, Depends(get_db)],
) -> ChatConversationResponse:
    trainer = _current_assigned_trainer(member, db)
    messages = (
        _conversation_messages(member, trainer, db)
        if trainer is not None
        else []
    )
    return _conversation_response(member, trainer, messages)


@router.post("/me/messages", response_model=ChatMessageResponse)
def send_member_message(
    data: ChatMessageCreate,
    member: Annotated[Member, Depends(get_current_member)],
    sender: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ChatMessageResponse:
    trainer = _current_assigned_trainer(member, db)
    if trainer is None or member.owner_admin_id is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Assign an active trainer before starting a chat.",
        )
    message = ChatMessage(
        owner_admin_id=member.owner_admin_id,
        member_id=member.id,
        trainer_id=trainer.id,
        sender_user_id=sender.id,
        body=data.body,
    )
    db.add(message)
    commit_or_conflict(db, "Message could not be sent.")
    db.refresh(message)
    return _message_response(message, member, trainer, sender)


@router.get(
    "/members/{member_id}",
    response_model=ChatConversationResponse,
)
def get_member_chat(
    member_id: uuid.UUID,
    trainer: Annotated[Trainer, Depends(get_current_trainer)],
    db: Annotated[Session, Depends(get_db)],
) -> ChatConversationResponse:
    member = _assigned_member(trainer, member_id, db)
    return _conversation_response(
        member,
        trainer,
        _conversation_messages(member, trainer, db),
    )


@router.post(
    "/members/{member_id}/messages",
    response_model=ChatMessageResponse,
)
def send_trainer_message(
    member_id: uuid.UUID,
    data: ChatMessageCreate,
    trainer: Annotated[Trainer, Depends(get_current_trainer)],
    sender: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ChatMessageResponse:
    member = _assigned_member(trainer, member_id, db)
    if trainer.owner_admin_id is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Your trainer account is not linked to a gym admin.",
        )
    message = ChatMessage(
        owner_admin_id=trainer.owner_admin_id,
        member_id=member.id,
        trainer_id=trainer.id,
        sender_user_id=sender.id,
        body=data.body,
    )
    db.add(message)
    commit_or_conflict(db, "Message could not be sent.")
    db.refresh(message)
    return _message_response(message, member, trainer, sender)
