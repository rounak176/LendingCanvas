from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

import pytest
from fastapi.testclient import TestClient

from lendcanvas.api.main import create_app
from lendcanvas.api.settings import Settings
from lendcanvas.domains.configurations.service import load_demo_bundle
from lendcanvas.domains.site_names.service import NameTaken, SiteNames, normalize_name
from lendcanvas.infrastructure.demo_name_registry import SQLiteNameRegistry


@pytest.fixture
def client(tmp_path, fixture_interpreter):
    settings = Settings(environment="test", demo_name_db=tmp_path / "names.sqlite3")
    with TestClient(create_app(settings, intent_interpreter=fixture_interpreter)) as client:
        yield client


def session_headers(client):
    token = client.post("/v1/demo/site-names/session").json()["sessionToken"]
    return {"X-LendCanvas-Demo-Session": token}


def propose_name(client, headers, configuration, name):
    response = client.post(
        "/v1/demo/chat/messages",
        headers=headers,
        json={"message": f"Name my website {name}", "configuration": configuration},
    )
    assert response.status_code == 200
    return response.json()


def test_two_customers_cannot_confirm_the_same_name(client):
    first, second = session_headers(client), session_headers(client)
    original = load_demo_bundle()["configuration"]
    proposal_a = propose_name(client, first, original, "Acme Credit")["proposal"]
    proposal_b = propose_name(client, second, original, "ACME-CREDIT")["proposal"]
    assert proposal_a and proposal_b  # Both saw availability before either confirmation.
    accepted = client.post(
        "/v1/demo/chat/apply",
        headers=first,
        json={"configuration": original, "proposal": proposal_a},
    )
    assert accepted.status_code == 200
    assert accepted.json()["configuration"]["site"]["slug"] == "acme-credit"
    assert (
        accepted.json()["configuration"]["branding"]["legalName"]
        == original["branding"]["legalName"]
    )
    rejected = client.post(
        "/v1/demo/chat/apply",
        headers=second,
        json={"configuration": original, "proposal": proposal_b},
    )
    assert rejected.status_code == 409
    assert rejected.json()["detail"]["messageKey"] == "platform.siteName.taken"
    reply = propose_name(client, second, original, " acme   credit ")
    assert reply["proposal"] is None
    assert reply["replyKey"] == "platform.siteName.taken"


def test_name_is_rehydrated_for_its_owner_only(client):
    owner, other = session_headers(client), session_headers(client)
    config = load_demo_bundle()["configuration"]
    proposal = propose_name(client, owner, config, "Acme Credit")["proposal"]
    assert (
        client.post(
            "/v1/demo/chat/apply",
            headers=owner,
            json={"configuration": config, "proposal": proposal},
        ).status_code
        == 200
    )
    owned = client.get("/v1/demo/configuration", headers=owner).json()["configuration"]
    assert owned["branding"]["displayName"] == "Acme Credit"
    assert owned["site"]["slug"] == "acme-credit"
    assert client.get("/v1/demo/configuration", headers=other).json()["configuration"] == config
    assert (
        client.get(
            "/v1/demo/site-names/availability", headers=owner, params={"name": "acme-credit"}
        ).json()["available"]
        is True
    )
    assert (
        client.get(
            "/v1/demo/site-names/availability", headers=other, params={"name": "acme-credit"}
        ).json()["available"]
        is False
    )


def test_unknown_session_cannot_claim_a_name(client):
    config = load_demo_bundle()["configuration"]
    headers = session_headers(client)
    proposal = propose_name(client, headers, config, "Acme Credit")["proposal"]
    result = client.post(
        "/v1/demo/chat/apply",
        headers={"X-LendCanvas-Demo-Session": "unrecognized-session-token"},
        json={"configuration": config, "proposal": proposal},
    )
    assert result.status_code == 401


@pytest.mark.parametrize(
    "name", ["Acme Credit", " ACME   CREDIT ", "acme-credit", "Acme.Credit", "ＡＣＭＥ Credit"]
)
def test_public_name_normalization(name):
    assert normalize_name(name).slug == "acme-credit"


@pytest.mark.parametrize("name", ["!", "ab", "a" * 64, "аcme", "https://example.com"])
def test_invalid_or_confusable_name_is_rejected(name):
    with pytest.raises(ValueError, match="platform.siteName.invalid"):
        normalize_name(name)


def test_reserved_platform_and_fixture_names_are_unavailable(client):
    for name in ("API", "Riverbend Credit Demo"):
        response = client.get("/v1/demo/site-names/availability", params={"name": name})
        assert response.json()["available"] is False
        assert response.json()["messageKey"] == "platform.siteName.taken"


def test_database_constraint_arbitrates_simultaneous_claims(tmp_path):
    path = tmp_path / "concurrent.sqlite3"
    repositories = [SQLiteNameRegistry(path), SQLiteNameRegistry(path)]
    tokens = [repository.resume_session(None) for repository in repositories]
    barrier = Barrier(2)

    def claim(index):
        barrier.wait(timeout=5)
        try:
            repositories[index].claim(normalize_name("Acme Credit"), tokens[index])
            return "claimed"
        except NameTaken:
            return "taken"

    with ThreadPoolExecutor(max_workers=2) as executor:
        assert sorted(executor.map(claim, [0, 1])) == ["claimed", "taken"]
    # New repository instances see the persisted winner after process-style restart.
    reopened = SQLiteNameRegistry(path)
    assert sum(reopened.current_name(token) is not None for token in tokens) == 1


def test_failed_rename_keeps_original_name_and_success_releases_it(tmp_path):
    repository = SQLiteNameRegistry(tmp_path / "rename.sqlite3")
    names = SiteNames(repository, set())
    first, second = repository.resume_session(None), repository.resume_session(None)
    names.reserve("Acme Credit", first)
    names.reserve("Birch Credit", second)
    with pytest.raises(NameTaken):
        names.reserve("Birch Credit", first)
    assert repository.current_name(first).slug == "acme-credit"
    assert not names.available("Acme Credit", second)
    names.reserve("Cedar Credit", first)
    assert names.available("Acme Credit", second)
    assert repository.current_name(first).slug == "cedar-credit"


def test_production_has_no_demo_name_endpoints():
    with TestClient(create_app(Settings(environment="production", enable_demo=False))) as client:
        assert client.post("/v1/demo/site-names/session").status_code == 404
        assert client.post("/v1/demo/chat/reset").status_code == 404
        assert (
            client.get("/v1/demo/site-names/availability", params={"name": "Acme"}).status_code
            == 404
        )


def test_reset_restores_defaults_and_releases_only_own_name(client):
    owner, other = session_headers(client), session_headers(client)
    original = load_demo_bundle()["configuration"]
    for headers, name in [(owner, "Acme Credit"), (other, "Birch Credit")]:
        proposal = propose_name(client, headers, original, name)["proposal"]
        assert (
            client.post(
                "/v1/demo/chat/apply",
                headers=headers,
                json={"configuration": original, "proposal": proposal},
            ).status_code
            == 200
        )
    reset = client.post("/v1/demo/chat/reset", headers=owner)
    assert reset.status_code == 200
    assert reset.json()["configuration"] == original
    assert reset.json()["replyKey"] == "platform.chat.reset.done"
    assert client.get("/v1/demo/configuration", headers=owner).json()["configuration"] == original
    assert (
        client.get(
            "/v1/demo/site-names/availability", headers=other, params={"name": "Acme Credit"}
        ).json()["available"]
        is True
    )
    assert (
        client.get("/v1/demo/configuration", headers=other).json()["configuration"]["site"]["slug"]
        == "birch-credit"
    )
    assert client.post("/v1/demo/chat/reset", headers=owner).status_code == 200


@pytest.mark.parametrize("token", [None, "unknown-session"])
def test_reset_requires_valid_session_and_preserves_reserved_names(client, token):
    owner = session_headers(client)
    original = load_demo_bundle()["configuration"]
    proposal = propose_name(client, owner, original, "Acme Credit")["proposal"]
    client.post(
        "/v1/demo/chat/apply",
        headers=owner,
        json={"configuration": original, "proposal": proposal},
    )
    headers = {"X-LendCanvas-Demo-Session": token} if token else {}
    assert client.post("/v1/demo/chat/reset", headers=headers).status_code == 401
    assert (
        client.get("/v1/demo/configuration", headers=owner).json()["configuration"]["site"]["slug"]
        == "acme-credit"
    )
