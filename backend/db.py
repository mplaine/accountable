"""The five tables, the connection, the path of the database file, and the date."""

import os
import sqlite3
from collections.abc import Generator
from contextlib import contextmanager
from datetime import UTC, date, datetime
from functools import cache
from pathlib import Path
from threading import Lock

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Connection,
    Date,
    DateTime,
    Engine,
    ForeignKey,
    Integer,
    MetaData,
    Table,
    Text,
    TypeDecorator,
    and_,
    column,
    create_engine,
    delete,
    event,
    func,
    insert,
    inspect,
    select,
    table,
)


class UTCDateTime(TypeDecorator):
    """This type holds a time in UTC. SQLite keeps no time zone, so the type removes it and adds it again."""

    impl = DateTime
    cache_ok = True

    def process_bind_param(self, value, dialect):
        return value and value.astimezone(UTC).replace(tzinfo=None)

    def process_result_value(self, value, dialect):
        return value and value.replace(tzinfo=UTC)


def whole(name: str, lowest: int, highest: int | None = None) -> CheckConstraint:
    # SQLite can keep a fraction in an integer column, so the rule names the type.
    rules = [func.typeof(column(name)) == "integer", column(name) >= lowest]
    if highest is not None:
        rules.append(column(name) <= highest)
    return CheckConstraint(and_(*rules))


def one_of(name: str, *values: str) -> CheckConstraint:
    return CheckConstraint(column(name).in_(values))


def link(name: str, target: str, on_delete: str) -> Column:
    return Column(name, ForeignKey(f"{target}.id", ondelete=on_delete), index=True)


metadata = MetaData()

# With sqlite_autoincrement, the number of a deleted record never returns.
organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", Text, nullable=False),
    Column("website", Text),
    Column("industry", Text),
    Column("notes", Text),
    sqlite_autoincrement=True,
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", Text, nullable=False),
    Column("email", Text),
    Column("phone", Text),
    Column("job_title", Text),
    link("organization_id", "organizations", "SET NULL"),
    Column("status", Text, nullable=False),
    one_of("status", "Lead", "Qualified", "Customer"),
    sqlite_autoincrement=True,
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", Text, nullable=False),
    link("organization_id", "organizations", "SET NULL"),
    link("contact_id", "contacts", "SET NULL"),
    Column("stage", Text, nullable=False),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("expected_close_date", Date),
    Column("closed_date", Date),
    Column("position", Integer, nullable=False),
    one_of("stage", "New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"),
    whole("value", 0),
    whole("probability", 0, 100),
    sqlite_autoincrement=True,
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", Text, nullable=False),
    link("contact_id", "contacts", "CASCADE"),
    link("deal_id", "deals", "CASCADE"),
    Column("description", Text, nullable=False),
    Column("happened_at", UTCDateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("done", Boolean, nullable=False),
    one_of("type", "Note", "Call", "Email"),
    CheckConstraint(column("contact_id").is_(None) != column("deal_id").is_(None)),
    sqlite_autoincrement=True,
)

stage_changes = Table(
    "stage_changes",
    metadata,
    Column("id", Integer, primary_key=True),
    link("deal_id", "deals", "CASCADE"),
    Column("from_stage", Text, nullable=False),
    Column("to_stage", Text, nullable=False),
    Column("changed_at", UTCDateTime, nullable=False),
    sqlite_autoincrement=True,
)

# SQLite keeps the highest number of each table here.
highest_ids = table("sqlite_sequence", column("name"), column("seq"))

LINKS = {"organization_id": "organizations", "contact_id": "contacts", "deal_id": "deals"}


def today() -> date:
    """The local date of this computer."""
    return date.today()


def now() -> datetime:
    return datetime.now(UTC)


def database_file() -> Path:
    default = Path(__file__).parent.parent / "data" / "accountable.db"
    return Path(os.environ.get("ACCOUNTABLE_DB") or default)


@cache
def engine(file: Path) -> Engine:
    file.parent.mkdir(parents=True, exist_ok=True)
    # With autocommit off, one transaction covers the tables and their rows.
    made = create_engine(f"sqlite:///{file}", connect_args={"autocommit": False})

    @event.listens_for(made, "connect")
    def check_links(connection: sqlite3.Connection, _) -> None:
        connection.setconfig(sqlite3.SQLITE_DBCONFIG_ENABLE_FKEY, True)

    return made


_one_at_a_time = Lock()


@contextmanager
def transaction() -> Generator[Connection]:
    """Make every change in the block, or none of them.

    The lock keeps two requests apart. Otherwise SQLite can refuse one that reads first and then writes.
    """
    with _one_at_a_time, engine(database_file()).begin() as connection:
        yield connection


def has_tables(connection: Connection) -> bool:
    return inspect(connection).has_table(organizations.name)


def prepare() -> None:
    """Fill a new database with the sample data. Change nothing in a database that has its tables."""
    from backend import sample  # `sample` needs the rules, and the rules need this file.

    with transaction() as connection:
        if not has_tables(connection):
            replace_all(connection, sample.build(today()))


def replace_all(connection: Connection, records: dict[str, list[dict]]) -> None:
    """Delete every row, and then add these records. They get numbers that no deleted record had."""
    metadata.create_all(connection)
    for one in reversed(metadata.sorted_tables):
        connection.execute(delete(one))
    used = {row.name: row.seq for row in connection.execute(select(highest_ids))}
    for one in metadata.sorted_tables:
        targets = LINKS | {"id": one.name}
        rows = [
            {
                key: value + used.get(targets[key], 0) if key in targets and value else value
                for key, value in row.items()
            }
            for row in records.get(one.name, [])
        ]
        if rows:
            connection.execute(insert(one), rows)
