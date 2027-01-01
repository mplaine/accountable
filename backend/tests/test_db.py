import sqlite3
from datetime import UTC, datetime

import pytest
from sqlalchemy import delete, func, insert, inspect, select, update
from sqlalchemy.exc import IntegrityError

from backend import db, sample
from backend.records import add_record


def count(table):
    with db.transaction() as connection:
        return connection.scalar(select(func.count()).select_from(table))


DEAL = {"name": "Website rebuild", "stage": "New", "value": 1000, "probability": 5, "position": 0}
ACTIVITY = {
    "type": "Call",
    "description": "Agreed the price",
    "happened_at": datetime(2027, 1, 14, tzinfo=UTC),
    "done": False,
}


@pytest.mark.usefixtures("empty_database")
@pytest.mark.parametrize(
    ("table", "row"),
    [
        (db.deals, DEAL | {"stage": "Maybe"}),
        (db.deals, DEAL | {"probability": 101}),
        (db.deals, DEAL | {"probability": -1}),
        (db.deals, DEAL | {"value": -1}),
        (db.deals, DEAL | {"value": 12.5}),
        (db.deals, DEAL | {"organization_id": 99}),
        (db.contacts, {"name": "Priya Shah", "status": "Friend"}),
        (db.activities, ACTIVITY),
        (db.activities, ACTIVITY | {"contact_id": 1, "deal_id": 1}),
        (db.activities, ACTIVITY | {"contact_id": 1, "type": "Visit"}),
    ],
)
def test_the_database_refuses(table, row):
    with db.transaction() as connection:
        connection.execute(insert(db.contacts), {"name": "Jonah Reyes", "status": "Lead"})
        connection.execute(insert(db.deals), DEAL)
    with pytest.raises(IntegrityError), db.transaction() as connection:
        connection.execute(insert(table), row)


@pytest.mark.usefixtures("empty_database")
def test_a_time_stays_in_utc():
    with db.transaction() as connection:
        connection.execute(insert(db.contacts), {"name": "Jonah Reyes", "status": "Lead"})
        connection.execute(insert(db.activities), ACTIVITY | {"contact_id": 1})
        assert connection.scalar(select(db.activities.c.happened_at)) == ACTIVITY["happened_at"]


def test_a_new_file_gets_the_sample_data():
    db.prepare()
    assert count(db.deals) == len(sample.build(db.today())["deals"])


def test_a_second_start_keeps_every_change_and_adds_nothing(new_file):
    db.prepare()
    before = count(db.contacts)
    with db.transaction() as connection:
        connection.execute(delete(db.contacts).where(db.contacts.c.id == 1))
        connection.execute(
            update(db.contacts).where(db.contacts.c.id == 2).values(name="Priya Shah")
        )
    db.engine(new_file).dispose()
    db.prepare()
    assert count(db.contacts) == before - 1
    with db.transaction() as connection:
        assert (
            connection.scalar(select(db.contacts.c.name).where(db.contacts.c.id == 2))
            == "Priya Shah"
        )


@pytest.mark.usefixtures("empty_database")
def test_an_emptied_database_stays_empty():
    db.prepare()
    assert count(db.organizations) == 0


def test_a_first_start_that_fails_halfway_leaves_no_tables(monkeypatch):
    records = sample.build(db.today())
    records["activities"][-1]["type"] = "Visit"
    with monkeypatch.context() as patch:
        patch.setattr(sample, "build", lambda today: records)
        with pytest.raises(IntegrityError):
            db.prepare()
    with db.transaction() as connection:
        assert inspect(connection).get_table_names() == []
    db.prepare()
    assert count(db.activities) == len(records["activities"])


def test_the_number_of_a_deleted_record_never_returns():
    db.prepare()
    with db.transaction() as connection:
        last = connection.scalars(select(func.max(db.deals.c.id))).one()
        connection.execute(delete(db.deals).where(db.deals.c.id == last))
        assert add_record(connection, db.deals, DEAL) == last + 1
        db.replace_all(connection, sample.build(db.today()))
        assert connection.scalar(select(func.min(db.deals.c.id))) == last + 2
        # The links still lead to the right records.
        names = select(db.organizations.c.name).join(db.deals).order_by(db.deals.c.id).limit(1)
        assert connection.scalar(names) == "Copper Kettle Cafes"


def test_the_file_is_an_ordinary_sqlite_file(new_file):
    db.prepare()
    with sqlite3.connect(new_file) as connection:
        assert connection.execute("pragma integrity_check").fetchone() == ("ok",)
