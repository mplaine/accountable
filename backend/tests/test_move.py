import pytest

from backend import db, deals


@pytest.fixture
def add(client):
    def add(name, stage="New", **fields):
        return client.post(
            "/api/deals", json={"name": name, "stage": stage, "value": 1000, **fields}
        ).json()["deal"]["id"]

    return add


@pytest.fixture
def order(client):
    def order(stage):
        cards = [deal for deal in client.get("/api/deals").json() if deal["stage"] == stage]
        return "".join(card["name"] for card in sorted(cards, key=lambda card: card["position"]))

    return order


@pytest.fixture
def move(client):
    def move(card, stage, above=None):
        return client.post(f"/api/deals/{card}/move", json={"stage": stage, "above": above})

    return move


@pytest.fixture
def board(add):
    """A new deal goes to the top, so the columns read ABC and XY."""
    return {
        name: add(name, stage)
        for name, stage in (("C", "New"), ("B", "New"), ("A", "New"), ("Y", "Won"), ("X", "Won"))
    }


def test_a_new_deal_goes_to_the_top(board, order):
    assert (order("New"), order("Won")) == ("ABC", "XY")


def test_a_card_lands_above_another_card(board, order, move):
    answer = move(board["B"], "Won", above=board["Y"]).json()
    assert (
        answer["deal"].items()
        >= {"stage": "Won", "probability": 100, "closed_date": "2027-01-14"}.items()
    )
    assert (order("New"), order("Won")) == ("AC", "XBY")


def test_a_card_lands_at_the_end_and_in_an_empty_column(board, order, move):
    move(board["A"], "Won")
    move(board["B"], "Lost")
    assert (order("New"), order("Won"), order("Lost")) == ("C", "XYA", "B")


def test_a_card_moves_higher_and_lower_in_its_own_column(client, board, order, move):
    client.patch(f"/api/deals/{board['C']}", json={"probability": 35})
    move(board["C"], "New", above=board["A"])
    assert order("New") == "CAB"
    move(board["C"], "New", above=board["B"])
    assert order("New") == "ACB"
    assert client.get(f"/api/deals/{board['C']}").json()["probability"] == 35
    assert client.get(f"/api/deals/{board['C']}/timeline").json() == []


def test_the_order_is_the_same_after_a_restart(board, order, move, new_file):
    move(board["C"], "New", above=board["B"])
    db.engine(new_file).dispose()
    db.prepare()
    assert order("New") == "ACB"


def test_a_stage_that_changes_in_the_form_puts_the_deal_at_the_top(client, board, order):
    client.patch(f"/api/deals/{board['C']}", json={"stage": "Won"})
    assert (order("New"), order("Won")) == ("AB", "CXY")
    client.patch(f"/api/deals/{board['Y']}", json={"name": "Z", "stage": "Won"})
    assert order("Won") == "CXZ"


def test_a_move_names_the_new_customer(client, add, move):
    contact = client.post("/api/contacts", json={"name": "Priya Shah"}).json()["id"]
    card = add("A", contact_id=contact)
    assert move(card, "Won").json()["new_customer"] == "Priya Shah"
    assert client.get(f"/api/contacts/{contact}").json()["status"] == "Customer"


def test_a_move_that_no_longer_fits_changes_nothing(client, board, move):
    before = client.get("/api/deals").json()
    assert move(board["A"], "Won", above=board["B"]).status_code == 404
    assert move(99, "Won").status_code == 404
    assert move(board["A"], "Maybe").status_code == 422
    assert client.get("/api/deals").json() == before
    assert client.get(f"/api/deals/{board['A']}/timeline").json() == []


def test_a_move_that_fails_halfway_changes_nothing(client, board, move, monkeypatch):
    before = client.get("/api/deals").json()

    def fail(*_):
        raise RuntimeError("The power is out.")

    with monkeypatch.context() as patch:
        patch.setattr(deals, "number_cards", fail)
        answer = move(board["A"], "Won")
    assert answer.status_code == 500
    assert list(answer.json()) == ["message"]
    assert "Try again." in answer.json()["message"]
    assert client.get("/api/deals").json() == before
    assert client.get(f"/api/deals/{board['A']}/timeline").json() == []
