"""Synthetic-only commands; only local name reservations persist. Never production routes."""

from fastapi import APIRouter, HTTPException, Request

from lendcanvas.api.routers.site_names import SessionHeader, site_names
from lendcanvas.chat.demo.configuration import (
    apply_operation,
    configuration_hash,
    validate_demo_configuration,
)
from lendcanvas.chat.demo.models import (
    DemoApplyRequest,
    DemoApplyResponse,
    DemoChatRequest,
    DemoChatResponse,
    SiteNameChange,
)
from lendcanvas.chat.graph import build_configuration_graph
from lendcanvas.chat.intent.models import IntentProviderError
from lendcanvas.domains.configurations.service import load_demo_bundle
from lendcanvas.domains.site_names.service import InvalidSession, NameTaken

router = APIRouter(prefix="/v1/demo/chat", tags=["synthetic-demo-chat"])


def require_valid_demo(configuration: dict) -> None:
    try:
        validate_demo_configuration(configuration)
    except ValueError as error:
        raise HTTPException(status_code=422, detail={"messageKey": str(error)}) from error


@router.post("/messages", response_model=DemoChatResponse)
def message(
    request: DemoChatRequest, http_request: Request, token: SessionHeader = None
) -> DemoChatResponse:
    require_valid_demo(request.configuration)
    try:
        result = build_configuration_graph(http_request.app.state.intent_interpreter).invoke(
            {
                "message": request.message,
                "configuration": request.configuration,
                "history": request.history,
            },
            {"recursion_limit": 8},
        )
    except IntentProviderError as error:
        raise HTTPException(
            status_code=error.status_code, detail={"messageKey": error.message_key}
        ) from None
    response = DemoChatResponse(
        replyKey=result["reply_key"],
        proposal=result.get("proposal"),
        replyText=result.get("reply_text"),
        suggestions=result.get("suggestions", []),
        paletteOptions=result.get("palette_options", False),
    )
    if response.proposal and isinstance(response.proposal.operation, SiteNameChange):
        if not site_names(http_request).available(response.proposal.operation.name, token):
            return DemoChatResponse(replyKey="platform.siteName.taken")
    return response


@router.post("/apply", response_model=DemoApplyResponse)
def apply(
    request: DemoApplyRequest, http_request: Request, token: SessionHeader = None
) -> DemoApplyResponse:
    require_valid_demo(request.configuration)
    if request.proposal.baseHash != configuration_hash(request.configuration):
        raise HTTPException(status_code=409, detail={"messageKey": "platform.errors.conflict"})
    try:
        candidate = apply_operation(request.configuration, request.proposal.operation)
    except ValueError as error:
        raise HTTPException(
            status_code=422, detail={"messageKey": "platform.chat.demo.invalidChange"}
        ) from error
    if isinstance(request.proposal.operation, SiteNameChange):
        try:
            site_names(http_request).reserve(request.proposal.operation.name, token)
        except NameTaken as error:
            raise HTTPException(status_code=409, detail={"messageKey": str(error)}) from error
        except InvalidSession as error:
            raise HTTPException(status_code=401, detail={"messageKey": str(error)}) from error
    return DemoApplyResponse(
        configuration=candidate,
        replyKey="platform.siteName.reserved"
        if isinstance(request.proposal.operation, SiteNameChange)
        else "platform.chat.demo.applied",
    )


@router.post("/reset", response_model=DemoApplyResponse)
def reset(http_request: Request, token: SessionHeader = None) -> DemoApplyResponse:
    configuration = load_demo_bundle()["configuration"]
    try:
        site_names(http_request).release(token)
    except InvalidSession as error:
        raise HTTPException(status_code=401, detail={"messageKey": str(error)}) from error
    return DemoApplyResponse(configuration=configuration, replyKey="platform.chat.reset.done")
