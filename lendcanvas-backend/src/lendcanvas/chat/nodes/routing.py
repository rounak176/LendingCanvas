from lendcanvas.chat.intents import SUPPORTED_INTENTS
from lendcanvas.chat.state import ChatState


def normalize_intent(state: ChatState) -> ChatState:
    """Use an explicit intent for scaffold checks; no LLM classification is claimed."""
    requested = state.get("intent", "")
    return {"intent": requested if requested in SUPPORTED_INTENTS else "clarify", "mode": "fixture"}


def route_intent(state: ChatState) -> str:
    return state["intent"]
