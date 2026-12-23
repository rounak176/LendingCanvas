"""Closed commands for a stateless, synthetic configuration-chat demonstration."""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StrictBool

from lendcanvas.chat.intent.models import ConversationTurn


class DemoModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class PaletteChange(DemoModel):
    kind: Literal["palette"]
    palette: Literal["navy_teal", "indigo_slate"]


class MaximumChange(DemoModel):
    kind: Literal["maximum_amount"]
    amount: Annotated[int, Field(strict=True, ge=1, le=1_000_000_000)]


class AppointmentsChange(DemoModel):
    kind: Literal["appointments"]
    enabled: StrictBool


class SiteNameChange(DemoModel):
    kind: Literal["site_name"]
    name: Annotated[str, Field(min_length=1, max_length=120)]


Operation = Annotated[
    PaletteChange | MaximumChange | AppointmentsChange | SiteNameChange, Field(discriminator="kind")
]


class DemoProposal(DemoModel):
    operation: Operation
    labelKey: str
    before: str
    after: str
    baseHash: Annotated[str, Field(pattern="^[a-f0-9]{64}$")]


class DemoChatRequest(DemoModel):
    message: Annotated[str, Field(min_length=1, max_length=2000)]
    configuration: dict
    history: Annotated[list[ConversationTurn], Field(max_length=8)] = Field(default_factory=list)


class DemoApplyRequest(DemoModel):
    configuration: dict
    proposal: DemoProposal


class DemoChatResponse(DemoModel):
    mode: Literal["demo"] = "demo"
    replyKey: str
    proposal: DemoProposal | None = None
    replyText: Annotated[str | None, Field(max_length=1200)] = None
    paletteOptions: bool = False
    suggestions: Annotated[list[str], Field(max_length=3)] = Field(default_factory=list)


class DemoApplyResponse(DemoModel):
    mode: Literal["demo"] = "demo"
    replyKey: str = "platform.chat.demo.applied"
    configuration: dict
