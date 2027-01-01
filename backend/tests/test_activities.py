from datetime import UTC, datetime

import pytest

from backend import db


@pytest.fixture
def owners(client):
    priya = client.post("/api/contacts", json={"name": "Priya Shah"}).json()["id"]
    jonah = client.post("/api/contacts", json={"name": "Jonah Reyes"}).json()["id"]
    deal = {"stage": "New", "value": 1000}
    hers = client.post(
        "/api/deals", json={"name": "Website rebuild", "contact_id": priya, **deal}
    ).json()["deal"]["id"]
    his = client.post(
        "/api/deals", json={"name": "Backup service", "contact_id": jonah, **deal}
    ).json()["deal"]["id"]
    return {"priya": priya, "jonah": jonah, "hers": hers, "his": his}


@pytest.fixture
def log(client):
    def log(**fields):
        return client.post(
            "/api/activities", json={"type": "Call", "description": "Agreed the price"} | fields
        )

    return log


def test_an_activity_with_no_time_gets_the_present_time(log, owners):
    entry = log(contact_id=owners["priya"]).json()
    assert datetime.fromisoformat(entry["at"]) == db.now()
    assert (
        entry.items()
        >= {"kind": "activity", "type": "Call", "follow_up_date": None, "done": False}.items()
    )


def test_a_time_with_a_zone_becomes_utc(log, owners):
    entry = log(contact_id=owners["priya"], happened_at="2027-01-01T09:30:00-08:00").json()
    assert datetime.fromisoformat(entry["at"]) == datetime(2027, 1, 1, 17, 30, tzinfo=UTC)


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("happened_at", "2027-01-14T20:01:00Z"),
        ("happened_at", "2027-01-01T09:30:00"),
        ("happened_at", None),
        ("description", "  "),
        ("description", "x" * 5001),
        ("type", "Visit"),
        ("follow_up_date", "0027-01-20"),
    ],
)
def test_a_wrong_value_saves_nothing(client, log, owners, field, value):
    answer = log(contact_id=owners["priya"], **{field: value})
    assert answer.status_code == 422
    assert list(answer.json()["fields"]) == [field]
    assert client.get(f"/api/contacts/{owners['priya']}/timeline").json() == []


def test_an_activity_belongs_to_one_record_that_exists(log, owners):
    assert log().status_code == 422
    assert log(contact_id=owners["priya"], deal_id=owners["hers"]).status_code == 422
    assert log(contact_id=99).status_code == 404
    assert log(deal_id=99).status_code == 404


def test_the_timeline_of_a_contact_holds_their_deals_and_nobody_elses(client, log, owners):
    log(contact_id=owners["priya"], description="First", happened_at="2027-01-01T10:00:00Z")
    log(deal_id=owners["hers"], description="Third", happened_at="2027-01-03T10:00:00Z")
    log(contact_id=owners["priya"], description="Second", happened_at="2027-01-02T10:00:00Z")
    log(deal_id=owners["his"], description="Of Jonah", happened_at="2027-01-04T10:00:00Z")
    client.post(f"/api/deals/{owners['hers']}/move", json={"stage": "Qualified", "above": None})

    timeline = client.get(f"/api/contacts/{owners['priya']}/timeline").json()
    assert [
        one.get("description") or f"{one['from_stage']} to {one['to_stage']}" for one in timeline
    ] == ["New to Qualified", "Third", "Second", "First"]
    assert [one["kind"] for one in timeline] == ["stage_change", "activity", "activity", "activity"]
    assert [one["deal_name"] for one in timeline] == [
        "Website rebuild",
        "Website rebuild",
        None,
        None,
    ]
    assert [one["deal_id"] for one in timeline] == [owners["hers"], owners["hers"], None, None]

    assert len(client.get(f"/api/deals/{owners['hers']}/timeline").json()) == 2
    assert client.get("/api/contacts/99/timeline").status_code == 404


def test_an_activity_can_be_changed_and_deleted(client, log, owners):
    entry = log(deal_id=owners["hers"], follow_up_date="2027-01-20").json()
    address = f"/api/activities/{entry['id']}"
    changed = client.patch(address, json={"type": "Email", "description": "Sent the quote"}).json()
    assert changed == entry | {"type": "Email", "description": "Sent the quote"}
    assert client.patch(address, json={"done": True}).json()["done"] is True
    assert client.patch(address, json={"done": False}).json()["done"] is False
    assert client.patch(address, json={"follow_up_date": None}).json()["follow_up_date"] is None
    assert client.patch(address, json={"contact_id": owners["priya"]}).status_code == 422
    assert client.delete(address).status_code == 204
    assert client.patch(address, json={"done": True}).status_code == 404
    assert client.delete(address).status_code == 404
    assert client.get(f"/api/deals/{owners['hers']}/timeline").json() == []


def test_a_new_follow_up_date_opens_the_follow_up_again(client, log, owners):
    entry = log(deal_id=owners["hers"], follow_up_date="2027-01-20").json()
    client.patch(f"/api/activities/{entry['id']}", json={"done": True})
    same = client.patch(
        f"/api/activities/{entry['id']}", json={"follow_up_date": "2027-01-20"}
    ).json()
    assert same["done"] is True
    later = client.patch(
        f"/api/activities/{entry['id']}", json={"follow_up_date": "2027-02-20"}
    ).json()
    assert later["done"] is False
