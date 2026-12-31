"""Request and response contracts for the ML endpoints."""
import math
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

SessionId = Annotated[str, Field(
    pattern=r"^[A-Za-z0-9_-]{8,64}$",
    description="Random ID per patient/device. Never a name or record number.")]
Feature = Annotated[float, Field(strict=True, allow_inf_nan=False, ge=-20, le=20)]


def _example_features():
    """A synthetic flat hand, already normalised. Illustration only, not patient data."""
    points = [(0.0, 0.0, 0.0)]
    for angle, length in zip((-50, -22, 0, 18, 36), (1.3, 1.8, 1.9, 1.8, 1.5)):
        a = math.radians(angle)
        for step in (0.55, 1.0, 1.35, 1.7):
            r = step * length / 1.7 if step != 0.55 else 0.55
            points.append((math.sin(a) * r, -math.cos(a) * r, 0.0))
    scale = math.hypot(points[9][0], points[9][1])
    return [round(v / scale, 6) for p in points for v in p]


class SessionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    session_id: SessionId


class PredictionRequest(SessionRequest):
    features: list[Feature] = Field(
        min_length=63, max_length=63,
        description="21 landmarks (x,y,z), wrist-centred, palm-scaled, left hands mirrored.")
    feature_version: Literal["wrist-palm-v1"] = "wrist-palm-v1"

    model_config = ConfigDict(extra="forbid", json_schema_extra={"examples": [{
        "session_id": "demo-session-001", "features": _example_features(),
        "feature_version": "wrist-palm-v1"}]})

    @field_validator("features")
    @classmethod
    def normalised(cls, values):
        """Catches raw MediaPipe values sent without normalisation."""
        if len(values) == 63:
            if any(abs(v) > 1e-3 for v in values[:3]):
                raise ValueError("features are not wrist-centred (first 3 must be 0)")
            if abs(math.hypot(*values[27:30]) - 1) > 1e-3:
                raise ValueError("features are not palm-scaled (landmark 9 length must be 1)")
        return values


class PredictionResponse(BaseModel):
    hand_detected: bool
    gesture: str | None = None
    confidence: float | None = Field(None, description="Model score from 0 to 1")
    status: str = Field(description=(
        "No hand | Uncertain - rejected | Neutral - no request | Hold still N/M | "
        "Accepted | Already handled - relax your hand | Duplicate suppressed (cooldown)"))
    request: str | None = None
    request_accepted: bool = False


class ResetResponse(BaseModel):
    session_id: str
    reset: bool = Field(description="False if no such session existed")


class ModelStatus(BaseModel):
    model_config = ConfigDict(protected_namespaces=())
    model_loaded: bool
    model_available: bool
    model_name: str | None
    feature_version: str | None
    expected_feature_version: str
    trained_at: str | None
    gestures: list[str]
    confidence_threshold: float
    stability_frames: int
    cooldown_seconds: float
    max_frame_gap_seconds: float


class GestureInfo(BaseModel):
    name: str
    request_description: str
    creates_request: bool
    pose_description: str


class Health(BaseModel):
    model_config = ConfigDict(protected_namespaces=())
    status: Literal["ok", "unavailable"]
    api_running: bool
    model_loaded: bool
    model_artifact_accessible: bool
    prediction_ready: bool
