import getpass
import sys

from pydantic import EmailStr, TypeAdapter, ValidationError
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from core.security import hash_password
from database.database import SessionLocal
from models.user_model import User


def main() -> int:
    email_input = input("Admin email: ").strip().lower()
    try:
        email = str(TypeAdapter(EmailStr).validate_python(email_input))
    except ValidationError:
        print("Please enter a valid email address.")
        return 1

    password = getpass.getpass("Admin password (8-128 characters): ")
    if not 8 <= len(password) <= 128:
        print("Password must be between 8 and 128 characters.")
        return 1

    with SessionLocal() as db:
        if db.scalar(select(User.id).where(User.email == email)):
            print("A user with this email already exists.")
            return 1

        db.add(
            User(
                email=email,
                hashed_password=hash_password(password),
                role="admin",
            )
        )
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            print("Could not create admin: the email is already in use.")
            return 1

    print(f"Admin created: {email}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
