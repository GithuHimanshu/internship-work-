from typing import Annotated

from pydantic import BeforeValidator, StringConstraints


def normalize_phone(value: object) -> object:
    if not isinstance(value, str):
        return value
    return "".join(character for character in value if character not in " -().")


MemberName = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True,
        min_length=1,
        max_length=100,
        pattern=r"^[\p{L}]+(?:[ '\u{2019}.-][\p{L}]+)*$",
    ),
]
PhoneNumber = Annotated[
    str,
    BeforeValidator(normalize_phone),
    StringConstraints(
        strip_whitespace=True,
        min_length=7,
        max_length=15,
        pattern=r"^\+?[0-9]{7,14}$",
    ),
]
ProfileText = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=255),
]


def normalize_email(value: object) -> object:
    return value.strip().lower() if isinstance(value, str) else value
