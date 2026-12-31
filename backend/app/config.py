"""API settings from environment variables. ML defaults come from caregesture.config."""
import os
from dataclasses import dataclass, field
from pathlib import Path

from caregesture import config as ml

API_VERSION = "0.5.0"


def _env(name, default, cast):
    return field(default_factory=lambda: cast(os.getenv(name, str(default))))


@dataclass(frozen=True)
class Settings:
    model_path: Path = ml.CLASSIFIER  # fixed: joblib files can run code, so not env-driven
    threshold: float = _env("CG_THRESHOLD", ml.THRESHOLD, float)
    stable_frames: int = _env("CG_STABLE_FRAMES", ml.STABLE_FRAMES, int)
    cooldown: float = _env("CG_COOLDOWN_SECONDS", ml.COOLDOWN_SECONDS, float)
    session_ttl: float = _env("CG_SESSION_TTL_SECONDS", 900, float)
    max_sessions: int = _env("CG_MAX_SESSIONS", 200, int)
    max_frame_gap: float = _env("CG_MAX_FRAME_GAP_SECONDS", 2, float)
    cors_origins: str = _env(
        "CG_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173", str)

    def __post_init__(self):
        if not 0 < self.threshold <= 1:
            raise ValueError("CG_THRESHOLD must be above 0 and at most 1")
        if self.stable_frames < 1 or self.max_sessions < 1:
            raise ValueError("Stable frames and max sessions must be at least 1")
        if not (self.cooldown >= 0 and self.max_frame_gap > 0):
            raise ValueError("Cooldown must be >= 0 and frame gap > 0")
        # Expiring a session forgets its cooldown, so it must outlive the cooldown.
        if not self.session_ttl > self.cooldown:
            raise ValueError("CG_SESSION_TTL_SECONDS must exceed the cooldown")
        if "*" in self.cors_origins:
            raise ValueError("Wildcard CORS origins are not allowed")

    @property
    def origins(self):
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]
