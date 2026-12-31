"""FastAPI application: run with  python -m uvicorn app.main:app --reload"""
import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import health, ml, requests
from app.config import API_VERSION, Settings
from app.core.exceptions import register_handlers
from app.services.ml_service import MLService


async def _cleanup(service):
    while True:
        await asyncio.sleep(60)
        service.sessions.purge()


def create_app(settings=None):
    settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(app):
        app.state.ml = MLService(settings)  # model is loaded once, here
        task = asyncio.create_task(_cleanup(app.state.ml))
        yield
        task.cancel()

    app = FastAPI(
        title="CareGesture API", version=API_VERSION, lifespan=lifespan,
        description="Prototype for routine patient communication. Not an emergency alert "
                    "or clinical system. No authentication yet: local use only.")
    app.add_middleware(CORSMiddleware, allow_origins=settings.origins,
                       allow_methods=["GET", "POST", "PATCH"],
                       allow_headers=["Content-Type"])
    register_handlers(app)
    for module in (health, ml, requests):
        app.include_router(module.router)
    return app


app = create_app()
