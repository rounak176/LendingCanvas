from typing import TypedDict


class ChatState(TypedDict, total=False):
    """Development-only graph state; no authentication or model adapter yet."""

    intent: str
    mode: str
    response_key: str
    action: str
