import pytest

NEW = {"name": "Priya Shah"}


@pytest.mark.parametrize("path", ["/docs", "/redoc", "/openapi.json"])
def test_the_documentation_pages_do_not_exist(client, path):
    assert client.get(path).status_code == 404


@pytest.mark.parametrize("host", ["crm.example.com", "192.168.1.20:5173", "localhost.example.com"])
def test_a_foreign_host_name_is_refused(client, host):
    assert client.get("/api/dashboard", headers={"Host": host}).status_code == 400
    assert client.post("/api/contacts", json=NEW, headers={"Host": host}).status_code == 400
    assert client.get("/api/contacts").json() == []


@pytest.mark.parametrize("host", ["localhost:5173", "127.0.0.1:8000"])
def test_this_computer_is_allowed(client, host):
    assert client.get("/api/dashboard", headers={"Host": host}).status_code == 200


def test_a_change_that_is_not_json_is_refused(client):
    text = '{"name": "Priya Shah"}'
    for answer in (
        client.post("/api/contacts", data=NEW),
        client.post("/api/contacts", files={"name": (None, "Priya Shah")}),
        client.post("/api/contacts", content=text, headers={"Content-Type": "text/plain"}),
        client.post("/api/contacts", content=text),
    ):
        assert answer.status_code == 415
        assert list(answer.json()) == ["message"]
    assert client.get("/api/contacts").json() == []


def test_no_answer_gives_another_website_permission(client):
    origin = {"Origin": "https://crm.example.com"}
    asked = client.options(
        "/api/contacts",
        headers=origin
        | {
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )
    assert asked.status_code == 405
    for answer in (asked, client.get("/api/contacts", headers=origin)):
        assert not [name for name in answer.headers if name.startswith("access-control")]
