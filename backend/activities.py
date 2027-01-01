"""The routes for activities, and the entries of every timeline."""

from fastapi import APIRouter
from sqlalchemy import (
    ColumnElement,
    Connection,
    Select,
    Table,
    delete,
    func,
    literal,
    or_,
    select,
    update,
)

from backend import db
from backend.records import Id, add_record, one_or_404, require
from backend.schemas import ActivityChange, NewActivity

router = APIRouter(prefix="/activities")

activities, changes, deals, contacts, organizations = (
    db.activities,
    db.stage_changes,
    db.deals,
    db.contacts,
    db.organizations,
)


def with_owner(table: Table, kind: str, at: ColumnElement, *fields: ColumnElement) -> Select:
    """Select entries with the names of their deal or contact, and of the organization."""
    is_activity = table is activities
    query = select(
        literal(kind).label("kind"),
        table.c.id,
        at.label("at"),
        *fields,
        table.c.deal_id,
        deals.c.name.label("deal_name"),
        (table.c.contact_id if is_activity else literal(None)).label("contact_id"),
        (contacts.c.name if is_activity else literal(None)).label("contact_name"),
        organizations.c.name.label("organization_name"),
    ).outerjoin(deals, deals.c.id == table.c.deal_id)
    if not is_activity:
        return query.outerjoin(organizations, organizations.c.id == deals.c.organization_id)
    organization = func.coalesce(deals.c.organization_id, contacts.c.organization_id)
    return query.outerjoin(contacts, contacts.c.id == table.c.contact_id).outerjoin(
        organizations, organizations.c.id == organization
    )


def activity_query() -> Select:
    fields = (
        activities.c.type,
        activities.c.description,
        activities.c.follow_up_date,
        activities.c.done,
    )
    return with_owner(activities, "activity", activities.c.happened_at, *fields)


def entries(
    connection: Connection,
    deal_id: int | None = None,
    contact_id: int | None = None,
    limit: int | None = None,
) -> list[dict]:
    """Return activities and stage entries, the newest first. With no owner, return those of every record."""
    logged = (
        activity_query()
        .order_by(activities.c.happened_at.desc(), activities.c.id.desc())
        .limit(limit)
    )
    moved = (
        with_owner(
            changes, "stage_change", changes.c.changed_at, changes.c.from_stage, changes.c.to_stage
        )
        .order_by(changes.c.changed_at.desc(), changes.c.id.desc())
        .limit(limit)
    )
    if deal_id is not None:
        logged, moved = (
            logged.where(activities.c.deal_id == deal_id),
            moved.where(changes.c.deal_id == deal_id),
        )
    if contact_id is not None:
        theirs = select(deals.c.id).where(deals.c.contact_id == contact_id)
        logged = logged.where(
            or_(activities.c.contact_id == contact_id, activities.c.deal_id.in_(theirs))
        )
        moved = moved.where(changes.c.deal_id.in_(theirs))
    rows = [dict(row) for query in (moved, logged) for row in connection.execute(query).mappings()]
    return sorted(rows, key=lambda row: row["at"], reverse=True)[:limit]


def read(connection: Connection, number: int) -> dict:
    return one_or_404(connection, activity_query().where(activities.c.id == number))


@router.post("", status_code=201)
def add(fields: NewActivity) -> dict:
    with db.transaction() as connection:
        sent = {"happened_at": db.now(), "done": False} | fields.sent()
        for table, owner in ((contacts, fields.contact_id), (deals, fields.deal_id)):
            if owner is not None:
                require(connection, table, owner)
        return read(connection, add_record(connection, activities, sent))


@router.patch("/{number}")
def change(number: Id, fields: ActivityChange) -> dict:
    with db.transaction() as connection:
        before = read(connection, number)
        sent = fields.sent()
        # A new follow-up date is a new follow-up, so it is open.
        if sent.get("follow_up_date", before["follow_up_date"]) != before["follow_up_date"]:
            sent = {"done": False} | sent
        if sent:
            connection.execute(update(activities).where(activities.c.id == number).values(sent))
        return read(connection, number)


@router.delete("/{number}", status_code=204)
def remove(number: Id) -> None:
    with db.transaction() as connection:
        require(connection, activities, number)
        connection.execute(delete(activities).where(activities.c.id == number))
