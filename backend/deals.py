from fastapi import APIRouter, HTTPException
from sqlalchemy import Connection, Select, bindparam, delete, select, update

from backend import activities, db
from backend.records import Id, activity_counts, add_record, check_links, one_or_404, require
from backend.rules import CLOSED, STAGES, change_stage
from backend.schemas import DealChange, FieldError, Move, NewDeal

router = APIRouter(prefix="/deals")


def query() -> Select:
    return (
        select(
            db.deals,
            db.organizations.c.name.label("organization_name"),
            db.contacts.c.name.label("contact_name"),
        )
        .outerjoin(db.organizations, db.organizations.c.id == db.deals.c.organization_id)
        .outerjoin(db.contacts, db.contacts.c.id == db.deals.c.contact_id)
        .order_by(db.deals.c.id)
    )


def read(connection: Connection, number: int) -> dict:
    deal = one_or_404(connection, query().where(db.deals.c.id == number))
    return deal | one_or_404(connection, activity_counts("deal_id", number))


def column(connection: Connection, stage: str, without: int) -> list[int]:
    """Return the cards of a column from top to bottom, without one of them."""
    deals = db.deals.c
    cards = (
        select(deals.id)
        .where(deals.stage == stage, deals.id != without)
        .order_by(deals.position, deals.id)
    )
    return list(connection.scalars(cards))


def number_cards(connection: Connection, cards: list[int]) -> None:
    connection.execute(
        update(db.deals)
        .where(db.deals.c.id == bindparam("card"))
        .values(position=bindparam("place")),
        [{"card": card, "place": place} for place, card in enumerate(cards)],
    )


def to_top(connection: Connection, deal: int, stage: str) -> None:
    number_cards(connection, [deal, *column(connection, stage, without=deal)])


def check_closed_fields(sent: dict, stage: str) -> None:
    """Check the two fields whose rules depend on the stage."""
    if stage in CLOSED:
        if sent.get("probability", STAGES[stage]) != STAGES[stage]:
            raise FieldError(
                "probability", "A won deal is always 100%, and a lost deal is always 0%."
            )
        if "closed_date" in sent and sent["closed_date"] is None:
            raise FieldError("closed_date", "Enter the day when the deal closed.")
    elif sent.get("closed_date") is not None:
        raise FieldError("closed_date", "Only a won or lost deal has a closed date.")


@router.get("")
def list_all() -> list[dict]:
    with db.transaction() as connection:
        return [dict(row) for row in connection.execute(query()).mappings()]


@router.post("", status_code=201)
def add(fields: NewDeal) -> dict:
    with db.transaction() as connection:
        sent = fields.sent()
        check_links(connection, sent)
        check_closed_fields(sent, fields.stage)
        row = {"probability": STAGES[fields.stage], "position": 0} | sent
        number = add_record(connection, db.deals, row)
        return save_stage(connection, number, sent, new=True)


@router.get("/{number}")
def get(number: Id) -> dict:
    with db.transaction() as connection:
        return read(connection, number)


@router.get("/{number}/timeline")
def timeline(number: Id) -> list[dict]:
    with db.transaction() as connection:
        require(connection, db.deals, number)
        return activities.entries(connection, deal_id=number)


@router.patch("/{number}")
def change(number: Id, fields: DealChange) -> dict:
    with db.transaction() as connection:
        before = read(connection, number)
        sent = fields.sent()
        check_links(connection, sent)
        check_closed_fields(sent, sent.get("stage", before["stage"]))
        # The stage changes after the other fields, so a won deal finds its new main contact.
        others = {name: value for name, value in sent.items() if name != "stage"}
        if others:
            connection.execute(update(db.deals).where(db.deals.c.id == number).values(others))
        if sent.get("stage", before["stage"]) == before["stage"]:
            return {"deal": read(connection, number), "new_customer": None}
        return save_stage(connection, number, sent)


def save_stage(connection: Connection, number: int, sent: dict, new: bool = False) -> dict:
    """Move a deal to the stage of the form. The probability and the date of the form win over the usual ones."""
    new_customer = change_stage(connection, number, sent["stage"], new=new)
    by_hand = {
        name: sent[name] for name in ("probability", "closed_date") if sent.get(name) is not None
    }
    if by_hand:
        connection.execute(update(db.deals).where(db.deals.c.id == number).values(by_hand))
    to_top(connection, number, sent["stage"])
    return {"deal": read(connection, number), "new_customer": new_customer}


@router.post("/{number}/move")
def move(number: Id, place: Move) -> dict:
    with db.transaction() as connection:
        require(connection, db.deals, number)
        cards = column(connection, place.stage, without=number)
        if place.above is not None and place.above not in cards:
            raise HTTPException(404, "The cards have changed. Nothing moved.")
        at = len(cards) if place.above is None else cards.index(place.above)
        new_customer = change_stage(connection, number, place.stage)
        number_cards(connection, [*cards[:at], number, *cards[at:]])
        return {"deal": read(connection, number), "new_customer": new_customer}


@router.delete("/{number}", status_code=204)
def remove(number: Id) -> None:
    with db.transaction() as connection:
        require(connection, db.deals, number)
        connection.execute(delete(db.deals).where(db.deals.c.id == number))
