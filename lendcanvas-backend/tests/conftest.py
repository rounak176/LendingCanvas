"""Offline interpreter fixtures. Test runs must never spend live provider quota."""

import pytest

from lendcanvas.chat.demo.graph import classify_demo_request
from lendcanvas.chat.intent.models import IntentDecision


class FixtureInterpreter:
    configured = True

    def interpret(self, message, history, configuration):
        extracted = classify_demo_request({"message": message})
        route, arguments = extracted["route"], extracted["arguments"]
        reply = "This feature is not supported in this test fixture."
        match route:
            case "site_name":
                return IntentDecision(
                    intent=route, assistant_reply=reply, site_name=arguments["name"]
                )
            case "palette":
                return IntentDecision(
                    intent=route,
                    assistant_reply=reply,
                    palette="indigo_slate" if arguments["palette"] == "indigo" else "navy_teal",
                )
            case "maximum_amount":
                return IntentDecision(
                    intent=route,
                    assistant_reply=reply,
                    maximum_amount=int(arguments["amount"].replace(",", "")),
                )
            case "appointments":
                return IntentDecision(
                    intent=route, assistant_reply=reply, appointments_enabled=arguments["enabled"]
                )
            case _:
                return IntentDecision(intent="unsupported", assistant_reply=reply)


@pytest.fixture
def fixture_interpreter():
    return FixtureInterpreter()
