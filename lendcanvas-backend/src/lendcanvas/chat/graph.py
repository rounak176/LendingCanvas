from langgraph.graph import END, START, StateGraph

from lendcanvas.chat.demo.graph import (
    DemoState,
    propose_appointments,
    propose_maximum,
    propose_palette,
    propose_site_name,
    validate_proposal,
)
from lendcanvas.chat.intent.models import ConversationTurn, IntentInterpreter
from lendcanvas.chat.intents import EDIT_INTENTS, SUPPORTED_INTENTS
from lendcanvas.chat.nodes.handlers import (
    clarify_response,
    help_response,
    preview_response,
    unavailable_edit,
)
from lendcanvas.chat.nodes.routing import normalize_intent, route_intent
from lendcanvas.chat.state import ChatState


class ConfigurationState(DemoState, total=False):
    history: list[ConversationTurn]
    reply_text: str | None
    suggestions: list[str]
    palette_options: bool


def build_configuration_graph(interpreter: IntentInterpreter):
    """LLM extraction followed by fixed routes and deterministic validation."""

    def classify(state: ConfigurationState) -> ConfigurationState:
        decision = interpreter.interpret(
            state["message"], state.get("history", []), state["configuration"]
        )
        arguments = decision.editable_arguments()
        if arguments is not None:
            return {
                "route": decision.intent,
                "arguments": arguments,
                "reply_text": None,
                "suggestions": decision.suggested_replies,
                "palette_options": decision.intent == "palette" or decision.show_palette_options,
            }
        # Model-authored prose is used only for conversational clarification/help.
        # Successful changes and errors always use server-owned keyed responses.
        reply = (
            decision.assistant_reply
            if decision.intent in {"help", "clarify", "unsupported"}
            else None
        )
        reply_kind = (
            decision.intent if decision.intent in {"help", "clarify", "unsupported"} else "clarify"
        )
        return {
            "route": "conversation",
            "arguments": {},
            "reply_text": reply,
            "reply_key": f"platform.chat.gemini.{reply_kind}",
            "suggestions": decision.suggested_replies,
            "palette_options": decision.intent == "palette" or decision.show_palette_options,
        }

    def converse(_: ConfigurationState) -> ConfigurationState:
        return {"proposal": None}

    def route(state: ConfigurationState) -> str:
        return state["route"]

    graph = StateGraph(ConfigurationState)
    graph.add_node("interpret_intent", classify)
    handlers = {
        "site_name": propose_site_name,
        "palette": propose_palette,
        "maximum_amount": propose_maximum,
        "appointments": propose_appointments,
    }
    for name, handler in handlers.items():
        graph.add_node(name, handler)
        graph.add_edge(name, "validate_proposal")
    graph.add_node("validate_proposal", validate_proposal)
    graph.add_node("conversation", converse)
    graph.add_edge(START, "interpret_intent")
    graph.add_conditional_edges(
        "interpret_intent", route, {name: name for name in (*handlers, "conversation")}
    )
    graph.add_edge("validate_proposal", END)
    graph.add_edge("conversation", END)
    return graph.compile()


def build_graph():
    """A real, bounded LangGraph skeleton with explicit fixture-only intent input.

    Model classification, proposals, persistence, and authorized commits are the
    next slice. Do not expose this development graph as an authenticated chat API.
    """
    builder = StateGraph(ChatState)
    builder.add_node("normalize_intent", normalize_intent)
    for intent in EDIT_INTENTS:
        builder.add_node(intent, unavailable_edit)
    builder.add_node("help", help_response)
    builder.add_node("preview_publish", preview_response)
    builder.add_node("clarify", clarify_response)
    builder.add_edge(START, "normalize_intent")
    routes = {intent: intent for intent in (*SUPPORTED_INTENTS, "clarify")}
    builder.add_conditional_edges("normalize_intent", route_intent, routes)
    for node in routes:
        builder.add_edge(node, END)
    return builder.compile()
