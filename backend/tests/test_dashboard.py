from datetime import date

import pytest

from backend import db


@pytest.fixture
def add(client):
    def add(stage="New", value=1000, **fields):
        answer = client.post(
            "/api/deals", json={"name": "Website rebuild", "stage": stage, "value": value, **fields}
        )
        return answer.json()["deal"]["id"]

    return add


@pytest.fixture
def move(client):
    return lambda deal, *stages: [
        client.post(f"/api/deals/{deal}/move", json={"stage": stage, "above": None})
        for stage in stages
    ]


@pytest.fixture
def dashboard(client):
    return lambda: client.get("/api/dashboard").json()


def funnel(dashboard):
    return [(step["stage"], step["value"], step["share"]) for step in dashboard()["funnel"]]


def test_an_empty_database_gives_zeros(dashboard):
    answer = dashboard()
    assert answer["today"] == "2027-01-14"
    assert answer["has_records"] is False
    assert (answer["open_value"], answer["open_count"], answer["expected_revenue"]) == (0, 0, 0)
    assert {(month["value"], month["count"]) for month in answer["won_months"]} == {(0, 0)}
    assert funnel(dashboard) == [
        (stage, 0, None) for stage in ("New", "Qualified", "Proposal", "Negotiation", "Won")
    ]
    assert answer["follow_ups"] == {"overdue": [], "today": [], "upcoming": []}
    assert answer["recent"] == []


def test_the_won_months(dashboard, add):
    add("Won", 500, closed_date="2027-01-14")
    add("Won", 700, closed_date="2027-01-01")
    add("Won", 900, closed_date="2026-12-31")
    add("Won", 40, closed_date="2026-02-01")
    add("Won", 9999, closed_date="2026-01-31")
    add("Lost", 9999, closed_date="2027-01-10")
    months = dashboard()["won_months"]
    assert [month["month"] for month in months] == [
        f"2026-{number:02}" for number in range(2, 13)
    ] + ["2027-01"]
    assert months[-1] == {"month": "2027-01", "value": 1200, "count": 2}
    assert months[-2] == {"month": "2026-12", "value": 900, "count": 1}
    assert months[-3] == {"month": "2026-11", "value": 0, "count": 0}
    assert months[0] == {"month": "2026-02", "value": 40, "count": 1}


def test_the_open_pipeline_leaves_out_closed_deals(dashboard, add):
    add("New", 10)
    add("New", 10)
    add("Negotiation", 1000, probability=90)
    add("Won", 5000)
    add("Lost", 5000)
    answer = dashboard()
    assert (answer["open_value"], answer["open_count"], answer["expected_revenue"]) == (
        1020,
        3,
        901,
    )
    assert answer["has_records"] is True


def test_the_funnel_counts_a_deal_in_its_stage_and_in_every_stage_before(dashboard, add, move):
    add("New", 100)
    add("Proposal", 1000)
    add("Won", 10000)
    move(add("New", 100000), "Qualified", "Lost")
    assert funnel(dashboard) == [
        ("New", 111100, None),
        ("Qualified", 111000, 100),
        ("Proposal", 11000, 10),
        ("Negotiation", 10000, 91),
        ("Won", 10000, 100),
    ]


def test_a_lost_deal_never_counts_in_won(dashboard, add, move):
    move(add("Won", 200), "Lost")
    add("Lost", 300)
    assert [value for _, value, _ in funnel(dashboard)] == [500, 200, 200, 200, 0]


def test_a_lost_deal_counts_up_to_its_last_stage_before_lost(dashboard, add, move):
    move(add("New", 100), "Negotiation", "Lost", "Qualified", "Lost")
    assert [value for _, value, _ in funnel(dashboard)] == [100, 100, 0, 0, 0]


def test_the_funnel_gives_no_share_when_the_stage_before_has_no_value(dashboard, add):
    add("New", 200)
    add("Qualified", 1)
    assert [share for _, _, share in funnel(dashboard)] == [None, 0, 0, None, None]


def test_a_share_rounds_a_half_up(dashboard, add):
    add("New", 195)
    add("Qualified", 5)
    assert funnel(dashboard)[1] == ("Qualified", 5, 3)


def test_the_follow_ups_come_in_three_groups(client, dashboard, add):
    organization = client.post("/api/organizations", json={"name": "Northside Bakery"}).json()["id"]
    contact = client.post(
        "/api/contacts", json={"name": "Priya Shah", "organization_id": organization}
    ).json()["id"]
    deal = add(organization_id=organization)
    for day, owner in (
        ("2027-01-13", {"deal_id": deal}),
        ("2027-01-02", {"contact_id": contact}),
        ("2027-01-14", {"deal_id": deal}),
        ("2027-02-20", {"deal_id": deal}),
        ("2027-01-15", {"deal_id": deal}),
    ):
        client.post(
            "/api/activities",
            json={"type": "Call", "description": day, "follow_up_date": day, **owner},
        )
    done = client.post(
        "/api/activities",
        json={
            "type": "Call",
            "description": "Done",
            "follow_up_date": "2027-01-03",
            "deal_id": deal,
        },
    ).json()
    client.patch(f"/api/activities/{done['id']}", json={"done": True})
    client.post("/api/activities", json={"type": "Call", "description": "No date", "deal_id": deal})

    groups = dashboard()["follow_ups"]
    assert {name: [one["description"] for one in rows] for name, rows in groups.items()} == {
        "overdue": ["2027-01-02", "2027-01-13"],
        "today": ["2027-01-14"],
        "upcoming": ["2027-01-15", "2027-02-20"],
    }
    assert (
        groups["overdue"][0].items()
        >= {
            "contact_id": contact,
            "contact_name": "Priya Shah",
            "deal_id": None,
            "organization_name": "Northside Bakery",
        }.items()
    )
    assert (
        groups["today"][0].items()
        >= {
            "deal_id": deal,
            "deal_name": "Website rebuild",
            "organization_name": "Northside Bakery",
        }.items()
    )


def test_recent_activity_has_the_latest_ten_entries(client, dashboard, add, move):
    deal = add()
    for number in range(10, 22):
        client.post(
            "/api/activities",
            json={
                "type": "Note",
                "description": str(number),
                "deal_id": deal,
                "happened_at": f"2026-12-{number}T10:00:00Z",
            },
        )
    move(deal, "Qualified")
    recent = dashboard()["recent"]
    assert len(recent) == 10
    assert (recent[0]["kind"], recent[0]["to_stage"]) == ("stage_change", "Qualified")
    assert [one["description"] for one in recent[1:]] == [
        str(number) for number in range(21, 12, -1)
    ]


def test_a_deal_that_is_won_counts_at_once(dashboard, add, move):
    deal = add("Negotiation", 800)
    assert dashboard()["won_months"][-1]["value"] == 0
    move(deal, "Won")
    answer = dashboard()
    assert answer["won_months"][-1] == {"month": "2027-01", "value": 800, "count": 1}
    assert answer["open_value"] == 0
    assert answer["funnel"][-1]["value"] == 800


def test_the_months_end_with_the_month_of_today(dashboard, monkeypatch):
    monkeypatch.setattr(db, "today", lambda: date(2028, 2, 29))
    months = [month["month"] for month in dashboard()["won_months"]]
    assert (months[0], months[-1], len(months)) == ("2027-03", "2028-02", 12)
