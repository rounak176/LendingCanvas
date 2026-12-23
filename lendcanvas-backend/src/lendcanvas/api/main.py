from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from lendcanvas.api.routers.configurations import contract_router, demo_router
from lendcanvas.api.routers.demo_chat import router as demo_chat_router
from lendcanvas.api.routers.health import router as health_router
from lendcanvas.api.routers.site_names import router as site_names_router
from lendcanvas.api.settings import Settings
from lendcanvas.chat.intent.models import IntentInterpreter
from lendcanvas.domains.configurations.service import load_resource
from lendcanvas.domains.site_names.service import SiteNames
from lendcanvas.infrastructure.demo_name_registry import SQLiteNameRegistry
from lendcanvas.infrastructure.gemini_intent import GeminiIntentInterpreter


def create_app(
    settings: Settings | None = None, *, intent_interpreter: IntentInterpreter | None = None
) -> FastAPI:
    settings = settings or Settings()
    app = FastAPI(title="LendCanvas API", version="0.1.0")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.web_origin],
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type", "X-LendCanvas-Demo-Session"],
    )
    app.include_router(health_router)
    app.include_router(contract_router)
    if settings.enable_demo:
        app.state.intent_interpreter = intent_interpreter or GeminiIntentInterpreter(settings)
        app.state.chat_status = {
            "provider": "gemini",
            "configured": app.state.intent_interpreter.configured,
            "model": settings.gemini_model,
        }
        app.state.site_names = SiteNames(
            SQLiteNameRegistry(settings.demo_name_db),
            set(load_resource("reserved-site-names.json")),
        )
        app.include_router(demo_router)
        app.include_router(demo_chat_router)
        app.include_router(site_names_router)
    return app


def main() -> None:
    import uvicorn

    uvicorn.run("lendcanvas.api.main:create_app", factory=True, host="127.0.0.1", port=8000)
