"""The stages and the rules for a change of stage. No other file changes a stage."""

from collections.abc import Iterable

from sqlalchemy import Connection, insert, select, update

from backend import db

# Each stage with the probability that a deal takes when it enters the stage.
STAGES = {"New": 5, "Qualified": 20, "Proposal": 40, "Negotiation": 70, "Won": 100, "Lost": 0}
CLOSED = ("Won", "Lost")


def change_stage(connection: Connection, deal_id: int, stage: str, new: bool = False) -> str | None:
    """Move a deal to a stage, or give a new deal its first one.

    Return the name of the main contact if the deal has just made them a customer.
    """
    deals, contacts = db.deals, db.contacts
    deal = connection.execute(
        select(deals.c.stage, deals.c.contact_id).where(deals.c.id == deal_id)
    ).one()
    if deal.stage == stage and not new:
        return None
    connection.execute(
        update(deals)
        .where(deals.c.id == deal_id)
        .values(
            stage=stage,
            probability=STAGES[stage],
            closed_date=db.today() if stage in CLOSED else None,
        )
    )
    if not new:
        connection.execute(
            insert(db.stage_changes).values(
                deal_id=deal_id, from_stage=deal.stage, to_stage=stage, changed_at=db.now()
            )
        )
    if stage != "Won":
        return None
    return connection.scalar(
        update(contacts)
        .where(contacts.c.id == deal.contact_id, contacts.c.status != "Customer")
        .values(status="Customer")
        .returning(contacts.c.name)
    )


def expected_revenue(deals: Iterable[tuple[int, int]]) -> int:
    """Add value times probability for each deal, and round the total once. A half rounds up."""
    return (sum(value * probability for value, probability in deals) + 50) // 100
