"""The one request that returns every figure and list on the dashboard."""

from datetime import date

from fastapi import APIRouter
from sqlalchemy import Connection, exists, or_, select

from backend import db
from backend.activities import activities, activity_query, entries
from backend.rules import CLOSED, STAGES, expected_revenue

router = APIRouter(prefix="/dashboard")

# The funnel has every stage but Lost.
STEPS = [stage for stage in STAGES if stage != "Lost"]


@router.get("")
def dashboard() -> dict:
    today = db.today()
    with db.transaction() as connection:
        deals = db.deals.c
        open_deals = connection.execute(
            select(deals.value, deals.probability).where(deals.stage.not_in(CLOSED))
        ).all()
        return {
            "today": today,
            "has_records": connection.scalar(
                select(
                    or_(
                        *(
                            exists().where(table.c.id > 0)
                            for table in (db.organizations, db.contacts, db.deals)
                        )
                    )
                )
            ),
            "won_months": won_months(connection, today),
            "open_value": sum(value for value, _ in open_deals),
            "open_count": len(open_deals),
            "expected_revenue": expected_revenue(open_deals),
            "funnel": funnel(connection),
            "follow_ups": follow_ups(connection, today),
            "recent": entries(connection, limit=10),
        }


def won_months(connection: Connection, today: date) -> list[dict]:
    """Return the wins of the last 12 months. The current month is the last one."""
    last = today.year * 12 + today.month - 1
    months = {f"{index // 12}-{index % 12 + 1:02}": [] for index in range(last - 11, last + 1)}
    won = select(db.deals.c.closed_date, db.deals.c.value).where(db.deals.c.stage == "Won")
    for closed, value in connection.execute(won):
        key = f"{closed:%Y-%m}"
        if key in months:
            months[key].append(value)
    return [
        {"month": key, "value": sum(values), "count": len(values)} for key, values in months.items()
    ]


def funnel(connection: Connection) -> list[dict]:
    """Return the value that reaches each stage, and its share of the stage before."""
    deals, changes = db.deals.c, db.stage_changes.c
    left = (
        select(changes.deal_id, changes.from_stage)
        .where(changes.to_stage == "Lost")
        .order_by(changes.id)
    )
    last_stage = {row.deal_id: row.from_stage for row in connection.execute(left)}
    values = dict.fromkeys(STEPS, 0)
    for number, stage, value in connection.execute(select(deals.id, deals.stage, deals.value)):
        if stage == "Lost":
            # A lost deal never counts in Won. A deal that started at Lost counts only in New.
            stage = last_stage.get(number, "New")
            stage = "Negotiation" if stage == "Won" else stage
        for step in STEPS[: STEPS.index(stage) + 1]:
            values[step] += value
    steps, before = [], 0
    for stage, value in values.items():
        share = (200 * value + before) // (2 * before) if before else None
        steps.append({"stage": stage, "value": value, "share": share})
        before = value
    return steps


def follow_ups(connection: Connection, today: date) -> dict[str, list[dict]]:
    groups: dict[str, list[dict]] = {"overdue": [], "today": [], "upcoming": []}
    still_open = activity_query().where(
        activities.c.follow_up_date.is_not(None), activities.c.done.is_(False)
    )
    for row in connection.execute(
        still_open.order_by(activities.c.follow_up_date, activities.c.id)
    ).mappings():
        day = row["follow_up_date"]
        groups["overdue" if day < today else "today" if day == today else "upcoming"].append(
            dict(row)
        )
    return groups
