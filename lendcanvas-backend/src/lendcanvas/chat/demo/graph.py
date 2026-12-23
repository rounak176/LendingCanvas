"""Bounded rule-based demo. This is not natural-language model interpretation."""

import re
from typing import TypedDict

from langgraph.graph import END, START, StateGraph

from lendcanvas.chat.demo.configuration import apply_operation, configuration_hash
from lendcanvas.chat.demo.models import (
    AppointmentsChange,
    DemoProposal,
    MaximumChange,
    PaletteChange,
    SiteNameChange,
)
from lendcanvas.domains.site_names.service import normalize_name


class DemoState(TypedDict, total=False):
    message: str
    configuration: dict
    route: str
    arguments: dict
    reply_key: str
    proposal: dict | None


def classify_demo_request(state: DemoState) -> DemoState:
    message = state["message"].strip().lower()
    palette = re.fullmatch(
        r"(?:use|switch to) (?:the )?(indigo|teal) (?:theme|palette)[.!]?", message
    )
    maximum = re.fullmatch(
        r"set (?:the )?maximum loan amount to (?:inr\s*|₹\s*)?([0-9][0-9,]*)[.!]?", message
    )
    appointments = re.fullmatch(r"turn (on|off) appointments[.!]?", message)
    name = re.fullmatch(
        r"(?:name|rename) my (?:website|site) (?:to )?(.+)", state["message"].strip(), re.IGNORECASE
    )
    if name:
        return {"route": "site_name", "arguments": {"name": name.group(1)}}
    if palette:
        return {"route": "palette", "arguments": {"palette": palette.group(1)}}
    if maximum:
        return {"route": "maximum_amount", "arguments": {"amount": maximum.group(1)}}
    if appointments:
        return {"route": "appointments", "arguments": {"enabled": appointments.group(1) == "on"}}
    return {"route": "clarify", "arguments": {}}


def propose_site_name(state: DemoState) -> DemoState:
    try:
        name = normalize_name(state["arguments"]["name"])
    except ValueError:
        return {"proposal": None, "reply_key": "platform.siteName.invalid"}
    return {
        "proposal": DemoProposal(
            operation=SiteNameChange(kind="site_name", name=name.display_name),
            labelKey="platform.chat.change.siteName",
            before=state["configuration"]["branding"]["displayName"],
            after=name.display_name,
            baseHash=configuration_hash(state["configuration"]),
        ).model_dump()
    }


def propose_palette(state: DemoState) -> DemoState:
    palette = "indigo_slate" if state["arguments"]["palette"] == "indigo" else "navy_teal"
    operation = PaletteChange(kind="palette", palette=palette)
    return {
        "proposal": DemoProposal(
            operation=operation,
            labelKey="platform.chat.change.palette",
            before=state["configuration"]["branding"]["theme"]["palette"],
            after=palette,
            baseHash=configuration_hash(state["configuration"]),
        ).model_dump()
    }


def propose_maximum(state: DemoState) -> DemoState:
    amount = int(state["arguments"]["amount"].replace(",", ""))
    if not 1 <= amount <= 1_000_000_000:
        return {"proposal": None, "reply_key": "platform.chat.demo.invalidChange"}
    return {
        "proposal": DemoProposal(
            operation=MaximumChange(kind="maximum_amount", amount=amount),
            labelKey="platform.chat.change.maximum",
            before=str(state["configuration"]["products"][0]["amount"]["maximum"]),
            after=str(amount),
            baseHash=configuration_hash(state["configuration"]),
        ).model_dump()
    }


def propose_appointments(state: DemoState) -> DemoState:
    enabled = state["arguments"]["enabled"]
    return {
        "proposal": DemoProposal(
            operation=AppointmentsChange(kind="appointments", enabled=enabled),
            labelKey="platform.chat.change.appointments",
            before=str(state["configuration"]["appointments"]["enabled"]).lower(),
            after=str(enabled).lower(),
            baseHash=configuration_hash(state["configuration"]),
        ).model_dump()
    }


def validate_proposal(state: DemoState) -> DemoState:
    if not state.get("proposal"):
        return {}
    proposal = DemoProposal.model_validate(state["proposal"])
    try:
        candidate = apply_operation(state["configuration"], proposal.operation)
    except ValueError:
        return {"proposal": None, "reply_key": "platform.chat.demo.invalidChange"}
    if candidate == state["configuration"]:
        return {"proposal": None, "reply_key": "platform.chat.demo.unchanged"}
    return {"reply_key": "platform.chat.demo.proposed"}


def clarify(_: DemoState) -> DemoState:
    return {"proposal": None, "reply_key": "platform.chat.demo.unsupported"}


def route_request(state: DemoState) -> str:
    return state["route"]


def build_demo_graph():
    graph = StateGraph(DemoState)
    graph.add_node("classify", classify_demo_request)
    graph.add_node("palette", propose_palette)
    graph.add_node("maximum_amount", propose_maximum)
    graph.add_node("appointments", propose_appointments)
    graph.add_node("site_name", propose_site_name)
    graph.add_node("validate", validate_proposal)
    graph.add_node("clarify", clarify)
    graph.add_edge(START, "classify")
    routes = {
        name: name for name in ("palette", "maximum_amount", "appointments", "site_name", "clarify")
    }
    graph.add_conditional_edges("classify", route_request, routes)
    for name in ("palette", "maximum_amount", "appointments", "site_name"):
        graph.add_edge(name, "validate")
    graph.add_edge("validate", END)
    graph.add_edge("clarify", END)
    return graph.compile()
