"""ML endpoints. Plain "def" so model work runs in a thread pool, not the event loop."""
from fastapi import APIRouter, Request

from app.schemas.prediction import (GestureInfo, ModelStatus, PredictionRequest,
                                    PredictionResponse, ResetResponse, SessionRequest)

router = APIRouter(prefix="/api/ml", tags=["ml"])
ERRORS = {422: {"description": "Invalid input"}, 429: {"description": "Session limit"},
          503: {"description": "Model unavailable"}}


@router.get("/status", response_model=ModelStatus)
def status(request: Request):
    return request.app.state.ml.status()


@router.get("/gestures", response_model=list[GestureInfo])
def gestures(request: Request):
    return request.app.state.ml.gestures()


@router.post("/predict", response_model=PredictionResponse, responses=ERRORS)
def predict(body: PredictionRequest, request: Request):
    """One call = one video frame. Send frames of a session one at a time, in order.

    A request is accepted after several agreeing frames, once; `request_accepted`
    is true only on that call.
    """
    return request.app.state.ml.predict(body.session_id, body.features)


@router.post("/no-hand", response_model=PredictionResponse, responses=ERRORS)
def no_hand(body: SessionRequest, request: Request):
    """Restart the stability count. A missing hand is never treated as Neutral."""
    return request.app.state.ml.no_hand(body.session_id)


@router.post("/reset", response_model=ResetResponse, responses=ERRORS)
def reset(body: SessionRequest, request: Request):
    """Clear one session's stability count. Its cooldown is kept."""
    existed = request.app.state.ml.sessions.reset(body.session_id)
    return ResetResponse(session_id=body.session_id, reset=existed)
