import pytest
from fastapi.testclient import TestClient
from jsonschema import Draft202012Validator
from pydantic import ValidationError

from lendcanvas.api.main import create_app
from lendcanvas.api.settings import Settings
from lendcanvas.chat.graph import build_graph
from lendcanvas.domains.configurations.service import load_demo_bundle, load_schema
from lendcanvas.domains.configurations.validation import run_self_tests


def test_contract_scenarios():
    bundle = load_demo_bundle()
    assert (
        run_self_tests(
            bundle["configuration"], bundle["catalogs"], Draft202012Validator(load_schema())
        )
        == 17
    )


def test_fixture_api_and_process_liveness():
    with TestClient(create_app(Settings(environment="test"))) as client:
        assert client.get("/healthz").json()["storage"] == "not_connected"
        response = client.get("/v1/demo/configuration")
        assert response.status_code == 200
        assert response.json()["configuration"]["site"]["demoOnly"] is True
        assert client.post("/v1/demo/configuration", json={}).status_code == 405


def test_production_cannot_expose_demo():
    with pytest.raises(ValidationError):
        Settings(environment="production", enable_demo=True)
    with TestClient(create_app(Settings(environment="production", enable_demo=False))) as client:
        assert client.get("/v1/demo/configuration").status_code == 404


@pytest.mark.parametrize("intent", ["unknown", "approve_lender", "run_python"])
def test_unregistered_intents_can_only_clarify(intent):
    result = build_graph().invoke({"intent": intent})
    assert result["response_key"] == "platform.chat.clarify"
    assert result["action"] == "none"


def test_edit_is_explicitly_unconnected():
    result = build_graph().invoke({"intent": "products"})
    assert result["response_key"] == "platform.scaffold.chat.notConnected"
    assert result["action"] == "none"
