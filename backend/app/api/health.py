import os

from fastapi import APIRouter, Request, Response

from app.schemas.prediction import Health

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health", response_model=Health, responses={503: {"model": Health}})
def health(request: Request, response: Response):
    service = request.app.state.ml
    path = service.settings.model_path
    ready = service.loaded.ready
    if not ready:
        response.status_code = 503
    return Health(status="ok" if ready else "unavailable", api_running=True,
                  model_loaded=ready, prediction_ready=ready,
                  model_artifact_accessible=path.is_file() and os.access(path, os.R_OK))
