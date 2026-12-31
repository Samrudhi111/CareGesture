"""Glue between the routes, the loaded model and the existing caregesture package."""
from app.core.exceptions import APIError
from app.core.model_loader import load_model
from app.schemas.prediction import PredictionResponse
from app.services.prediction_session import SessionManager
from caregesture.feature_extractor import FEATURE_VERSION
from caregesture.gesture_mapping import LABELS, POSES, request_for


class MLService:
    def __init__(self, settings):
        self.settings = settings
        self.loaded = load_model(settings.model_path)
        self.sessions = SessionManager(self.loaded.model, settings)

    def require_ready(self):
        if not self.loaded.ready:
            raise APIError(503, "model_unavailable", self.loaded.error)

    def predict(self, session_id, features):
        self.require_ready()
        result = self.sessions.predict(session_id, features)
        return self._response(result)

    def no_hand(self, session_id):
        self.require_ready()
        self.sessions.no_hand(session_id)
        return PredictionResponse(hand_detected=False, status="No hand")

    @staticmethod
    def _response(result):
        return PredictionResponse(
            hand_detected=result.hand_detected, gesture=result.gesture,
            confidence=result.score, status=result.status, request=result.request,
            request_accepted=result.request is not None)

    def status(self):
        metadata = self.loaded.metadata or {}
        return {
            "model_loaded": self.loaded.ready,
            "model_available": self.settings.model_path.is_file(),
            "model_name": metadata.get("model_name"),
            "feature_version": metadata.get("feature_version"),
            "expected_feature_version": FEATURE_VERSION,
            "trained_at": metadata.get("trained_at"),
            "gestures": LABELS,
            "confidence_threshold": self.settings.threshold,
            "stability_frames": self.settings.stable_frames,
            "cooldown_seconds": self.settings.cooldown,
            "max_frame_gap_seconds": self.settings.max_frame_gap,
        }

    @staticmethod
    def gestures():
        return [{"name": name, "request_description": request_for(name) or "No request",
                 "creates_request": request_for(name) is not None,
                 "pose_description": POSES[name]} for name in LABELS]
