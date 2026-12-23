from lendcanvas.chat.state import ChatState


def unavailable_edit(_: ChatState) -> ChatState:
    return {"response_key": "platform.scaffold.chat.notConnected", "action": "none"}


def help_response(_: ChatState) -> ChatState:
    return {"response_key": "platform.scaffold.chat.help", "action": "none"}


def preview_response(_: ChatState) -> ChatState:
    return {"response_key": "platform.scaffold.chat.preview", "action": "open_local_preview"}


def clarify_response(_: ChatState) -> ChatState:
    return {"response_key": "platform.chat.clarify", "action": "none"}
