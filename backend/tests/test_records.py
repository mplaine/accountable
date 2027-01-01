import pytest


def add(client, kind, **fields):
    answer = client.post(f"/api/{kind}", json=fields)
    assert answer.status_code == 201, answer.text
    return answer.json()


def add_deal(client, **fields):
    return add(
        client, "deals", **({"name": "Website rebuild", "stage": "New", "value": 1000} | fields)
    )["deal"]


def read(client, kind, number):
    answer = client.get(f"/api/{kind}/{number}")
    assert answer.status_code == 200, answer.text
    return answer.json()


NEW = {
    "organizations": {
        "name": "Northside Bakery",
        "industry": "Food and drink",
        "notes": "Opens early",
    },
    "contacts": {
        "name": "Priya Shah",
        "email": "priya@example.com",
        "phone": "555-0100",
        "job_title": "Owner",
        "status": "Qualified",
    },
    "deals": {
        "name": "Website rebuild",
        "stage": "Proposal",
        "value": 14200,
        "probability": 55,
        "expected_close_date": "2027-02-01",
    },
}


@pytest.mark.parametrize("kind", NEW)
def test_a_record_can_be_added_read_changed_and_deleted(client, kind):
    made = add(client, kind, **NEW[kind])
    record = made["deal"] if kind == "deals" else made
    assert NEW[kind].items() <= record.items()
    assert read(client, kind, record["id"]).items() >= NEW[kind].items()
    assert [one["id"] for one in client.get(f"/api/{kind}").json()] == [record["id"]]

    assert (
        client.patch(f"/api/{kind}/{record['id']}", json={"name": "  New name "}).status_code == 200
    )
    assert read(client, kind, record["id"]).items() >= (NEW[kind] | {"name": "New name"}).items()

    assert client.delete(f"/api/{kind}/{record['id']}").status_code == 204
    assert client.get(f"/api/{kind}").json() == []
    for answer in (
        client.get(f"/api/{kind}/{record['id']}"),
        client.patch(f"/api/{kind}/{record['id']}", json={"name": "Again"}),
        client.delete(f"/api/{kind}/{record['id']}"),
    ):
        assert answer.status_code == 404
        assert answer.json() == {
            "message": "This record no longer exists. Refresh the page to see the current records."
        }


@pytest.mark.parametrize("number", ["0", "-1", "abc", "99999999999999999999"])
def test_an_address_that_never_existed_gives_404(client, number):
    assert client.get(f"/api/contacts/{number}").status_code == 404


WRONG = [
    ("organizations", "name", "   "),
    ("organizations", "name", "x" * 201),
    ("organizations", "name", None),
    ("organizations", "notes", "x" * 5001),
    ("organizations", "website", "javascript:alert(1)"),
    ("organizations", "website", "ftp://example.com"),
    ("organizations", "website", "https://user@example.com"),
    ("organizations", "website", "none"),
    # The address has 193 characters, and "https://" makes it too long to save again.
    ("organizations", "website", "x" * 181 + ".example.com"),
    ("contacts", "email", "priya"),
    ("contacts", "status", "Friend"),
    ("contacts", "organization_id", 99),
    ("contacts", "organization_id", 99999999999999999999),
    ("deals", "value", -1),
    ("deals", "value", 12.5),
    ("deals", "value", 1_000_000_000),
    ("deals", "value", ""),
    ("deals", "value", None),
    ("deals", "probability", 101),
    ("deals", "probability", ""),
    ("deals", "stage", "Maybe"),
    ("deals", "organization_id", 99),
    ("deals", "contact_id", 99),
    ("deals", "expected_close_date", "0027-01-15"),
    ("deals", "expected_close_date", "soon"),
]


@pytest.mark.parametrize(("kind", "field", "value"), WRONG)
def test_a_wrong_value_gives_a_message_for_its_field_and_saves_nothing(client, kind, field, value):
    answer = client.post(f"/api/{kind}", json=NEW[kind] | {field: value})
    assert answer.status_code == 422
    assert list(answer.json()["fields"]) == [field]
    assert answer.json()["fields"][field].endswith(".")
    assert client.get(f"/api/{kind}").json() == []

    made = add(client, kind, **NEW[kind])
    number = (made["deal"] if kind == "deals" else made)["id"]
    before = read(client, kind, number)
    assert client.patch(f"/api/{kind}/{number}", json={field: value}).status_code == 422
    assert read(client, kind, number) == before


def test_every_wrong_field_gets_its_message(client):
    fields = client.post("/api/deals", json={"name": "", "stage": "New", "value": -1}).json()[
        "fields"
    ]
    assert set(fields) == {"name", "value"}


def test_a_closed_date_cannot_be_in_the_future(client):
    won = {"name": "Website rebuild", "stage": "Won", "value": 1000}
    assert (
        "closed_date"
        in client.post("/api/deals", json=won | {"closed_date": "2027-01-15"}).json()["fields"]
    )
    assert (
        add(client, "deals", **won, closed_date="2027-01-14")["deal"]["closed_date"] == "2027-01-14"
    )


def test_a_value_of_zero_is_valid(client):
    assert add_deal(client, value=0)["value"] == 0


def test_a_new_contact_is_a_lead(client):
    assert add(client, "contacts", name="Priya Shah")["status"] == "Lead"


def test_empty_text_is_no_value(client):
    contact = add(client, "contacts", name="Priya Shah", email=" ", phone="")
    assert (contact["email"], contact["phone"]) == (None, None)


@pytest.mark.parametrize(
    ("typed", "saved"),
    [
        ("northside.example.com", "https://northside.example.com"),
        ("http://northside.example.com/menu?day=1", "http://northside.example.com/menu?day=1"),
        ("HTTPS://northside.example.com", "https://northside.example.com"),
        ("northside.example.com:8080", "https://northside.example.com:8080"),
        ("x" * 180 + ".example.com", "https://" + "x" * 180 + ".example.com"),
    ],
)
def test_a_website_gets_https_when_it_is_left_out(client, typed, saved):
    assert add(client, "organizations", name="Northside Bakery", website=typed)["website"] == saved


@pytest.fixture
def linked(client):
    """One organization with two contacts and two deals, and some entries in their timelines."""
    organization = add(client, "organizations", name="Northside Bakery")["id"]
    priya = add(client, "contacts", name="Priya Shah", organization_id=organization)["id"]
    add(client, "contacts", name="Jonah Reyes", organization_id=organization)
    first = add_deal(client, organization_id=organization, contact_id=priya)["id"]
    second = add_deal(
        client, name="Backup service", organization_id=organization, contact_id=priya
    )["id"]
    for owner in (
        {"contact_id": priya},
        {"contact_id": priya, "follow_up_date": "2027-01-20"},
        {"deal_id": first, "follow_up_date": "2027-01-20"},
    ):
        add(client, "activities", type="Call", description="Agreed the price", **owner)
    client.post(f"/api/deals/{first}/move", json={"stage": "Proposal", "above": None})
    return {"organization": organization, "priya": priya, "first": first, "second": second}


def test_the_counts_match_the_records(client, linked):
    organization = read(client, "organizations", linked["organization"])
    assert (organization["contact_count"], organization["deal_count"]) == (2, 2)
    assert client.get("/api/organizations").json() == [organization]
    contact = read(client, "contacts", linked["priya"])
    assert contact["organization_name"] == "Northside Bakery"
    assert (contact["deal_count"], contact["activity_count"], contact["open_follow_up_count"]) == (
        2,
        2,
        1,
    )
    deal = read(client, "deals", linked["first"])
    assert (deal["organization_name"], deal["contact_name"]) == ("Northside Bakery", "Priya Shah")
    assert (deal["activity_count"], deal["open_follow_up_count"]) == (1, 1)


def test_a_deleted_organization_leaves_its_contacts_and_deals(client, linked):
    client.delete(f"/api/organizations/{linked['organization']}")
    contacts, deals = client.get("/api/contacts").json(), client.get("/api/deals").json()
    assert (len(contacts), len(deals)) == (2, 2)
    assert all(
        one["organization_id"] is None and one["organization_name"] is None
        for one in contacts + deals
    )


def test_a_deleted_contact_takes_only_their_own_activities(client, linked):
    client.delete(f"/api/contacts/{linked['priya']}")
    deals = client.get("/api/deals").json()
    assert [one["contact_id"] for one in deals] == [None, None]
    assert len(client.get(f"/api/deals/{linked['first']}/timeline").json()) == 2


def test_a_deleted_deal_takes_its_activities_and_stage_entries(client, linked):
    client.delete(f"/api/deals/{linked['first']}")
    assert client.get(f"/api/deals/{linked['first']}/timeline").status_code == 404
    timeline = client.get(f"/api/contacts/{linked['priya']}/timeline").json()
    assert [(one["kind"], one["deal_id"]) for one in timeline] == [
        ("activity", None),
        ("activity", None),
    ]
    assert all(one["kind"] == "activity" for one in client.get("/api/dashboard").json()["recent"])


@pytest.mark.parametrize(("stage", "probability"), [("Won", 100), ("Lost", 0)])
def test_a_deal_can_start_closed(client, stage, probability):
    contact = add(client, "contacts", name="Priya Shah")["id"]
    answer = add(
        client, "deals", name="Website rebuild", stage=stage, value=1000, contact_id=contact
    )
    assert (answer["deal"]["closed_date"], answer["deal"]["probability"]) == (
        "2027-01-14",
        probability,
    )
    assert answer["new_customer"] == ("Priya Shah" if stage == "Won" else None)
    assert client.get(f"/api/deals/{answer['deal']['id']}/timeline").json() == []


def test_an_edit_can_change_the_stage_and_keep_a_date_chosen_by_hand(client):
    contact = add(client, "contacts", name="Priya Shah")["id"]
    deal = add_deal(client, expected_close_date="2027-02-01")["id"]
    answer = client.patch(
        f"/api/deals/{deal}",
        json={"stage": "Won", "closed_date": "2027-01-10", "contact_id": contact},
    ).json()
    assert answer["new_customer"] == "Priya Shah"
    assert (
        answer["deal"].items()
        >= {
            "stage": "Won",
            "probability": 100,
            "closed_date": "2027-01-10",
            "expected_close_date": "2027-02-01",
        }.items()
    )
    # A later edit of another field keeps the date.
    assert (
        client.patch(f"/api/deals/{deal}", json={"name": "New name"}).json()["deal"]["closed_date"]
        == "2027-01-10"
    )


def test_a_probability_set_by_hand_stays_until_the_stage_changes(client):
    deal = add_deal(client, probability=35)["id"]
    assert (
        client.patch(f"/api/deals/{deal}", json={"name": "New name"}).json()["deal"]["probability"]
        == 35
    )
    assert (
        client.patch(f"/api/deals/{deal}", json={"stage": "Proposal"}).json()["deal"]["probability"]
        == 40
    )
    assert (
        client.patch(f"/api/deals/{deal}", json={"stage": "Qualified", "probability": 65}).json()[
            "deal"
        ]["probability"]
        == 65
    )


def test_a_closed_deal_keeps_the_probability_of_its_stage(client):
    deal = add_deal(client, stage="Won")["id"]
    assert list(client.patch(f"/api/deals/{deal}", json={"probability": 50}).json()["fields"]) == [
        "probability"
    ]
    assert list(
        client.patch(f"/api/deals/{deal}", json={"closed_date": None}).json()["fields"]
    ) == ["closed_date"]


def test_an_open_deal_has_no_closed_date(client):
    deal = add_deal(client)["id"]
    assert list(
        client.patch(f"/api/deals/{deal}", json={"closed_date": "2027-01-10"}).json()["fields"]
    ) == ["closed_date"]
    assert client.patch(f"/api/deals/{deal}", json={"closed_date": None}).status_code == 200
