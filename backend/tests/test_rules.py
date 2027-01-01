from datetime import date

import pytest
from sqlalchemy import select

from backend import db, rules
from backend.records import add_record

pytestmark = pytest.mark.usefixtures("empty_database")


def add_deal(connection, stage="New", new=True, **fields):
    row = {
        "name": "Website rebuild",
        "stage": stage,
        "value": 1000,
        "probability": 0,
        "position": 0,
        **fields,
    }
    deal = add_record(connection, db.deals, row)
    if new:
        rules.change_stage(connection, deal, stage, new=True)
    return deal


def read(connection, deal):
    return connection.execute(select(db.deals).where(db.deals.c.id == deal)).one()


def entries(connection, deal):
    changes = db.stage_changes
    rows = connection.execute(
        select(changes).where(changes.c.deal_id == deal).order_by(changes.c.id)
    )
    return [(row.from_stage, row.to_stage) for row in rows]


@pytest.mark.parametrize(
    ("stage", "usual"),
    [
        ("New", 5),
        ("Qualified", 20),
        ("Proposal", 40),
        ("Negotiation", 70),
        ("Won", 100),
        ("Lost", 0),
    ],
)
def test_each_stage_gives_its_usual_probability(stage, usual):
    with db.transaction() as connection:
        deal = add_deal(connection, "Lost" if stage != "Lost" else "New")
        rules.change_stage(connection, deal, stage)
        assert read(connection, deal).probability == usual


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_a_closed_stage_sets_the_closed_date_and_keeps_the_expected_date(stage):
    with db.transaction() as connection:
        deal = add_deal(connection, expected_close_date=date(2027, 2, 1))
        rules.change_stage(connection, deal, stage)
        assert read(connection, deal).closed_date == date(2027, 1, 14)
        assert read(connection, deal).expected_close_date == date(2027, 2, 1)
        rules.change_stage(connection, deal, "Proposal")
        assert read(connection, deal).closed_date is None
        assert read(connection, deal).expected_close_date == date(2027, 2, 1)


def test_a_won_deal_makes_its_main_contact_a_customer_for_good():
    with db.transaction() as connection:
        contact = add_record(connection, db.contacts, {"name": "Priya Shah", "status": "Lead"})
        status = select(db.contacts.c.status).where(db.contacts.c.id == contact)
        deal = add_deal(connection, contact_id=contact)
        assert rules.change_stage(connection, deal, "Won") == "Priya Shah"
        assert connection.scalar(status) == "Customer"
        rules.change_stage(connection, deal, "New")
        assert connection.scalar(status) == "Customer"
        # The contact is a customer already, so there is nothing to tell.
        assert rules.change_stage(connection, deal, "Won") is None


def test_a_won_deal_needs_no_main_contact():
    with db.transaction() as connection:
        deal = add_deal(connection)
        assert rules.change_stage(connection, deal, "Won") is None
        assert read(connection, deal).stage == "Won"


def test_each_change_of_stage_adds_one_entry():
    with db.transaction() as connection:
        deal = add_deal(connection)
        rules.change_stage(connection, deal, "Proposal")
        rules.change_stage(connection, deal, "Lost")
        assert entries(connection, deal) == [("New", "Proposal"), ("Proposal", "Lost")]


def test_a_new_deal_and_the_same_stage_add_no_entry():
    with db.transaction() as connection:
        deal = add_deal(connection, "Won")
        assert read(connection, deal).closed_date == date(2027, 1, 14)
        rules.change_stage(connection, deal, "Won")
        assert entries(connection, deal) == []


def test_the_same_stage_keeps_a_probability_that_was_set_by_hand():
    with db.transaction() as connection:
        deal = add_deal(connection, new=False, probability=35)
        rules.change_stage(connection, deal, "New")
        assert read(connection, deal).probability == 35


# frontend/src/lib/deals.test.ts holds the same examples.
def test_expected_revenue_adds_the_exact_amounts_first_and_rounds_a_half_up():
    assert rules.expected_revenue([(10, 5), (10, 5)]) == 1
    assert rules.expected_revenue([(50, 5)]) == 3
    assert rules.expected_revenue([]) == 0
