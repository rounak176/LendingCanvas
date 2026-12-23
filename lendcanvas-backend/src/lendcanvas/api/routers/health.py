from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(tags=["health"])


class HealthResponse(BaseModel):
    status: str = "ok"
    service: str = "lendcanvas-api"
    storage: str = "not_connected"


@router.get("/healthz", response_model=HealthResponse)
def health() -> HealthResponse:
    """Process liveness only; this does not claim database readiness."""
    return HealthResponse()
