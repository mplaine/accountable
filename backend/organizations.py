from fastapi import APIRouter
from sqlalchemy import Connection, Select, delete, func, select, update

from backend import db
from backend.records import Id, add_record, one_or_404, require
from backend.schemas import NewOrganization, OrganizationChange

router = APIRouter(prefix="/organizations")


def query() -> Select:
    counts = [
        select(func.count())
        .where(table.c.organization_id == db.organizations.c.id)
        .scalar_subquery()
        .label(name)
        for name, table in (("contact_count", db.contacts), ("deal_count", db.deals))
    ]
    return select(db.organizations, *counts).order_by(db.organizations.c.id)


def read(connection: Connection, number: int) -> dict:
    return one_or_404(connection, query().where(db.organizations.c.id == number))


@router.get("")
def list_all() -> list[dict]:
    with db.transaction() as connection:
        return [dict(row) for row in connection.execute(query()).mappings()]


@router.post("", status_code=201)
def add(fields: NewOrganization) -> dict:
    with db.transaction() as connection:
        return read(connection, add_record(connection, db.organizations, fields.sent()))


@router.get("/{number}")
def get(number: Id) -> dict:
    with db.transaction() as connection:
        return read(connection, number)


@router.patch("/{number}")
def change(number: Id, fields: OrganizationChange) -> dict:
    with db.transaction() as connection:
        require(connection, db.organizations, number)
        if sent := fields.sent():
            connection.execute(
                update(db.organizations).where(db.organizations.c.id == number).values(sent)
            )
        return read(connection, number)


@router.delete("/{number}", status_code=204)
def remove(number: Id) -> None:
    with db.transaction() as connection:
        require(connection, db.organizations, number)
        connection.execute(delete(db.organizations).where(db.organizations.c.id == number))
