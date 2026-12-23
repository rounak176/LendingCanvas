from fastapi import APIRouter, Request

from lendcanvas.api.routers.site_names import SessionHeader, site_names
from lendcanvas.domains.configurations.service import load_demo_bundle, load_schema

contract_router = APIRouter(prefix="/v1/contracts", tags=["contracts"])
demo_router = APIRouter(prefix="/v1/demo", tags=["synthetic-demo"])


@contract_router.get("/lender-config")
def get_configuration_schema() -> dict:
    return load_schema()


@demo_router.get("/configuration")
def get_demo_configuration(request: Request, token: SessionHeader = None) -> dict:
    """Full internal fixture, never a public tenant publication endpoint."""
    bundle = load_demo_bundle()
    bundle["chat"] = request.app.state.chat_status
    name = site_names(request).repository.current_name(token)
    if name:
        bundle["configuration"]["branding"]["displayName"] = name.display_name
        bundle["configuration"]["site"]["slug"] = name.slug
    return bundle
