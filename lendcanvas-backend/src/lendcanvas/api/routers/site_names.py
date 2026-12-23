from typing import Annotated

from fastapi import APIRouter, Header, HTTPException, Query, Request

from lendcanvas.domains.site_names.service import SiteNames, normalize_name

router = APIRouter(prefix="/v1/demo/site-names", tags=["synthetic-demo-names"])
SessionHeader = Annotated[str | None, Header(alias="X-LendCanvas-Demo-Session", max_length=128)]


def site_names(request: Request) -> SiteNames:
    return request.app.state.site_names


@router.post("/session")
def session(request: Request, token: SessionHeader = None) -> dict:
    # This token only owns a local demo name; it is not customer authentication.
    return {"mode": "demo", "sessionToken": site_names(request).repository.resume_session(token)}


@router.get("/availability")
def availability(
    request: Request,
    name: Annotated[str, Query(min_length=1, max_length=120)],
    token: SessionHeader = None,
) -> dict:
    try:
        normalized = normalize_name(name)
        available = site_names(request).available(name, token)
    except ValueError as error:
        raise HTTPException(status_code=422, detail={"messageKey": str(error)}) from error
    return {
        "mode": "demo",
        "slug": normalized.slug,
        "available": available,
        "messageKey": "platform.siteName.available" if available else "platform.siteName.taken",
    }
