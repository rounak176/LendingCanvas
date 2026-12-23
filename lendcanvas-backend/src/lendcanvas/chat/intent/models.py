"""The only decisions an intent provider may return to the configuration graph."""

from typing import Literal, Protocol

from pydantic import BaseModel, ConfigDict, Field, StrictBool, field_validator


class ConversationTurn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    role: Literal["user", "assistant"]
    text: str = Field(min_length=1, max_length=2000)


class IntentDecision(BaseModel):
    model_config = ConfigDict(extra="forbid")
    intent: Literal[
        "site_name", "palette", "maximum_amount", "appointments", "clarify", "help", "unsupported"
    ]
    assistant_reply: str = Field(min_length=1, max_length=1200)
    site_name: str | None = Field(default=None, max_length=120)
    palette: Literal["navy_teal", "indigo_slate"] | None = None
    maximum_amount: int | None = Field(default=None, strict=True, ge=1, le=1_000_000_000)
    appointments_enabled: StrictBool | None = None
    show_palette_options: StrictBool = False
    suggested_replies: list[str] = Field(default_factory=list, max_length=3)

    @field_validator("suggested_replies")
    @classmethod
    def bound_suggestions(cls, values: list[str]) -> list[str]:
        if any(not value.strip() or len(value) > 160 for value in values):
            raise ValueError("Suggestions must contain 1–160 characters")
        return list(dict.fromkeys(value.strip() for value in values))

    def editable_arguments(self) -> dict | None:
        """Translate a closed extraction into existing deterministic node inputs."""
        fields = {
            "site_name": self.site_name,
            "palette": self.palette,
            "maximum_amount": self.maximum_amount,
            "appointments": self.appointments_enabled,
        }
        # Multiple extracted operations or missing values need clarification.
        if self.intent not in fields or fields[self.intent] is None:
            return None
        if sum(value is not None for value in fields.values()) != 1:
            return None
        match self.intent:
            case "site_name":
                return {"name": self.site_name}
            case "palette":
                return {"palette": "indigo" if self.palette == "indigo_slate" else "teal"}
            case "maximum_amount":
                return {"amount": str(self.maximum_amount)}
            case "appointments":
                return {"enabled": self.appointments_enabled}
        return None


class IntentProviderError(Exception):
    def __init__(self, message_key: str, status_code: int = 503):
        super().__init__(message_key)
        self.message_key = message_key
        self.status_code = status_code


class IntentInterpreter(Protocol):
    configured: bool

    def interpret(
        self, message: str, history: list[ConversationTurn], configuration: dict
    ) -> IntentDecision: ...
