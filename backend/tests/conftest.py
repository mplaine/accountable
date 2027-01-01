import os
import time

# The tests run behind UTC, because a date that passes through UTC moves by one day there.
os.environ["TZ"] = "America/Los_Angeles"
if hasattr(time, "tzset"):
    time.tzset()

from datetime import UTC, date, datetime

import pytest
from fastapi.testclient import TestClient

from backend import db

TODAY = date(2027, 1, 14)
NOW = datetime(2027, 1, 14, 20, 0, tzinfo=UTC)  # noon in Los Angeles


@pytest.fixture(autouse=True)
def new_file(tmp_path, monkeypatch):
    """Every test has a database file of its own, and the same date and time."""
    file = tmp_path / "accountable.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(file))
    monkeypatch.setattr(db, "today", lambda: TODAY)
    monkeypatch.setattr(db, "now", lambda: NOW)
    yield file
    db.engine(file).dispose()


@pytest.fixture
def empty_database(new_file):
    with db.transaction() as connection:
        db.replace_all(connection, {})
    return new_file


@pytest.fixture
def client(empty_database):
    from backend.app import app

    with TestClient(app, base_url="http://localhost", raise_server_exceptions=False) as client:
        yield client
