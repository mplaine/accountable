"""The parts that every kind of record shares."""

from typing import Annotated

from fastapi import HTTPException, Path
from sqlalchemy import Connection, Select, Table, func, insert, select

from backend import db
from backend.schemas import FieldError

GONE = "This record no longer exists. Refresh the page to see the current records."

Id = Annotated[int, Path(ge=1, le=2**63 - 1)]


def exists(connection: Connection, table: Table, number: int) -> bool:
    return connection.scalar(select(table.c.id).where(table.c.id == number)) is not None


def require(connection: Connection, table: Table, number: int) -> None:
    if not exists(connection, table, number):
        raise HTTPException(404, GONE)


def add_record(connection: Connection, table: Table, fields: dict) -> int:
    """Add a row, and return its id. SQLAlchemy raises an error if the database returns no id."""
    return connection.execute(insert(table).values(fields).returning(table.c.id)).scalar_one()


def check_links(connection: Connection, sent: dict) -> None:
    """Refuse an organization or a contact that does not exist."""
    for field, table in (("organization_id", db.organizations), ("contact_id", db.contacts)):
        if sent.get(field) is not None and not exists(connection, table, sent[field]):
            raise FieldError(field)


def one_or_404(connection: Connection, query: Select) -> dict:
    row = connection.execute(query).mappings().first()
    if row is None:
        raise HTTPException(404, GONE)
    return dict(row)


def activity_counts(field: str, number: int) -> Select:
    """Count the activities of one contact or one deal, for the delete message."""
    activities = db.activities
    is_open = activities.c.follow_up_date.is_not(None) & activities.c.done.is_(False)
    return select(
        func.count().label("activity_count"),
        func.count().filter(is_open).label("open_follow_up_count"),
    ).where(activities.c[field] == number)
