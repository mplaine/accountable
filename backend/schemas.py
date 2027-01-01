"""The fields that each request accepts, their limits, and the message for each wrong value."""

import re
from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import (
    AfterValidator,
    AwareDatetime,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)

from backend import db

MESSAGES = {
    "name": "Enter a name with at most 200 characters.",
    "website": "Enter a web address such as example.com, with at most 200 characters.",
    "industry": "Use at most 200 characters.",
    "notes": "Use at most 5,000 characters.",
    "email": "Enter an email address such as name@example.com.",
    "phone": "Use at most 200 characters.",
    "job_title": "Use at most 200 characters.",
    "organization_id": "Choose an organization from the list.",
    "contact_id": "Choose a contact from the list.",
    "status": "Choose a status from the list.",
    "stage": "Choose a stage from the list.",
    "value": "Enter whole dollars from 0 to 999,999,999.",
    "probability": "Enter a whole number from 0 to 100.",
    "expected_close_date": "Enter a full date, such as 1/15/2027.",
    "closed_date": "Enter a full date that is not in the future.",
    "type": "Choose a note, a call or an email.",
    "description": "Enter a description with at most 5,000 characters.",
    "happened_at": "Enter a full date and time that is not in the future.",
    "follow_up_date": "Enter a full date, such as 1/15/2027.",
}


class FieldError(Exception):
    """A value that is wrong only beside the saved records."""

    def __init__(self, field: str, message: str | None = None):
        self.fields = {field: message or MESSAGES[field]}


def check(right: bool) -> None:
    if not right:
        raise ValueError("The value is not valid.")


def blank_to_none(value):
    return None if isinstance(value, str) and not value.strip() else value


def web_address(value: str) -> str:
    if "://" not in value:
        value = f"https://{value}"
    scheme, rest = value.split("://", 1)
    check(re.fullmatch(r"https?", scheme, re.IGNORECASE) is not None)
    check(re.fullmatch(r"[\w-]+(\.[\w-]+)+(:\d{1,5})?([/?#]\S*)?", rest) is not None)
    address = f"{scheme.lower()}://{rest}"
    # A longer address could not pass the limit of `Name` when the form sends it again.
    check(len(address) <= 200)
    return address


def real_year(value: date) -> date:
    # Chrome reads 1/15/27 as the year 27.
    check(2000 <= value.year <= 2100)
    return value


def not_after_today(value: date) -> date:
    check(value <= db.today())
    return value


def not_after_now(value: datetime) -> datetime:
    check(value <= db.now())
    return value


Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
LongText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=5000)]
Email = Annotated[Name, StringConstraints(pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")]
Website = Annotated[Name, AfterValidator(web_address)]
Link = Annotated[int, Field(ge=1, le=2**63 - 1)]
Day = Annotated[date, AfterValidator(real_year)]
ClosedDay = Annotated[Day, AfterValidator(not_after_today)]
Moment = Annotated[AwareDatetime, AfterValidator(real_year), AfterValidator(not_after_now)]
Blank = BeforeValidator(blank_to_none)

Stage = Literal["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]


class Fields(BaseModel):
    model_config = ConfigDict(extra="forbid")

    def sent(self) -> dict:
        """Return only the fields that the request names."""
        return self.model_dump(exclude_unset=True)


class NewOrganization(Fields):
    name: Name
    website: Annotated[Website | None, Blank] = None
    industry: Annotated[Name | None, Blank] = None
    notes: Annotated[LongText | None, Blank] = None


class NewContact(Fields):
    name: Name
    email: Annotated[Email | None, Blank] = None
    phone: Annotated[Name | None, Blank] = None
    job_title: Annotated[Name | None, Blank] = None
    organization_id: Link | None = None
    status: Literal["Lead", "Qualified", "Customer"] = "Lead"


class NewDeal(Fields):
    name: Name
    organization_id: Link | None = None
    contact_id: Link | None = None
    stage: Stage
    value: Annotated[int, Field(ge=0, le=999_999_999)]
    probability: Annotated[int, Field(ge=0, le=100)] = 0
    expected_close_date: Annotated[Day | None, Blank] = None
    closed_date: Annotated[ClosedDay | None, Blank] = None


class ActivityChange(Fields):
    type: Literal["Note", "Call", "Email"] = "Note"
    description: LongText = ""
    happened_at: Moment = Field(default_factory=db.now)
    follow_up_date: Annotated[Day | None, Blank] = None
    done: bool = False


class NewActivity(ActivityChange):
    type: Literal["Note", "Call", "Email"]
    description: LongText
    contact_id: Link | None = None
    deal_id: Link | None = None

    @model_validator(mode="after")
    def has_one_owner(self):
        check((self.contact_id is None) != (self.deal_id is None))
        return self


# A change can leave out any field. `sent` never returns these defaults.
class OrganizationChange(NewOrganization):
    name: Name = ""


class ContactChange(NewContact):
    name: Name = ""


class DealChange(NewDeal):
    name: Name = ""
    stage: Stage = "New"
    value: Annotated[int, Field(ge=0, le=999_999_999)] = 0


class Move(Fields):
    stage: Stage
    # The card below the new place, or null for the end of the column.
    above: int | None
