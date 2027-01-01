from fastapi import APIRouter
from sqlalchemy import Connection, Select, delete, func, insert, select, update

from backend import activities, db
from backend.records import Id, activity_counts, check_links, one_or_404, require
from backend.schemas import ContactChange, NewContact

router = APIRouter(prefix="/contacts")


def query() -> Select:
    return (
        select(db.contacts, db.organizations.c.name.label("organization_name"))
        .outerjoin(db.organizations)
        .order_by(db.contacts.c.id)
    )


def read(connection: Connection, number: int) -> dict:
    contact = one_or_404(connection, query().where(db.contacts.c.id == number))
    deals = select(func.count().label("deal_count")).where(db.deals.c.contact_id == number)
    return contact | one_or_404(connection, deals) | one_or_404(connection, activity_counts("contact_id", number))


@router.get("")
def list_all() -> list[dict]:
    with db.transaction() as connection:
        return [dict(row) for row in connection.execute(query()).mappings()]


@router.post("", status_code=201)
def add(fields: NewContact) -> dict:
    with db.transaction() as connection:
        sent = {"status": "Lead"} | fields.sent()
        check_links(connection, sent)
        number = connection.execute(insert(db.contacts).values(sent)).inserted_primary_key.id
        return read(connection, number)


@router.get("/{number}")
def get(number: Id) -> dict:
    with db.transaction() as connection:
        return read(connection, number)


@router.get("/{number}/timeline")
def timeline(number: Id) -> list[dict]:
    with db.transaction() as connection:
        require(connection, db.contacts, number)
        return activities.entries(connection, contact_id=number)


@router.patch("/{number}")
def change(number: Id, fields: ContactChange) -> dict:
    with db.transaction() as connection:
        require(connection, db.contacts, number)
        sent = fields.sent()
        check_links(connection, sent)
        if sent:
            connection.execute(update(db.contacts).where(db.contacts.c.id == number).values(sent))
        return read(connection, number)


@router.delete("/{number}", status_code=204)
def remove(number: Id) -> None:
    with db.transaction() as connection:
        require(connection, db.contacts, number)
        connection.execute(delete(db.contacts).where(db.contacts.c.id == number))
