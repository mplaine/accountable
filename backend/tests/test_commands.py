import io
import sqlite3

import pytest
from sqlalchemy import func, select

from backend import commands, db


def count():
    with db.transaction() as connection:
        return {
            table.name: connection.scalar(select(func.count()).select_from(table))
            for table in db.metadata.sorted_tables
        }


def run(monkeypatch, command, answer):
    monkeypatch.setattr("sys.stdin", io.StringIO(answer))
    commands.main([command])


@pytest.mark.parametrize("command", ["seed", "empty"])
@pytest.mark.parametrize("answer", ["y\n", "YES\n", "no\n", "\n", ""])
def test_only_yes_continues(monkeypatch, capsys, command, answer):
    db.prepare()
    with db.transaction() as connection:
        connection.execute(db.deals.update().where(db.deals.c.id == 1).values(name="My own deal"))
    before = count()
    run(monkeypatch, command, answer)
    assert count() == before
    with db.transaction() as connection:
        assert connection.scalar(select(db.deals.c.name).where(db.deals.c.id == 1)) == "My own deal"
    output = capsys.readouterr().out
    assert "285 records" in output
    assert "25 organizations, 60 contacts, 50 deals and 150 activities" in output
    assert "keeps no copy" in output
    assert "Nothing changed" in output


def test_empty_removes_every_record(monkeypatch, capsys):
    db.prepare()
    run(monkeypatch, "empty", "yes\n")
    assert set(count().values()) == {0}
    assert "no records" in capsys.readouterr().out
    db.prepare()
    assert set(count().values()) == {0}


def test_seed_replaces_all_data_with_the_sample(monkeypatch):
    db.prepare()
    sample = count()
    with db.transaction() as connection:
        connection.execute(db.deals.delete())
        connection.execute(db.organizations.insert(), {"name": "My own company"})
    run(monkeypatch, "seed", "yes\n")
    assert count() == sample


@pytest.mark.parametrize(("command", "organizations"), [("seed", 25), ("empty", 0)])
def test_a_command_works_before_the_first_start(monkeypatch, command, organizations):
    run(monkeypatch, command, "yes\n")
    db.prepare()
    assert count()["organizations"] == organizations


def test_no_before_the_first_start_still_gives_the_sample_later(monkeypatch):
    run(monkeypatch, "empty", "no\n")
    db.prepare()
    assert count()["organizations"] == 25


@pytest.mark.parametrize(("command", "organizations"), [("seed", 25), ("empty", 0)])
def test_a_command_works_while_another_program_has_the_database_open(
    monkeypatch, new_file, command, organizations
):
    db.prepare()
    other = sqlite3.connect(new_file, autocommit=False)
    other.execute("select * from deals").fetchall()
    other.rollback()
    run(monkeypatch, command, "yes\n")
    assert other.execute("select count(*) from organizations").fetchone() == (organizations,)
    other.close()
