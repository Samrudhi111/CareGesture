"""Model + decision rules. No webcam or GUI code, so FastAPI can reuse it later."""
import time
from dataclasses import dataclass

import joblib
import numpy as np

from . import config
from .feature_extractor import FEATURE_VERSION
from .gesture_mapping import NEUTRAL, request_for
from .stability_checker import StabilityChecker


@dataclass
class Result:
    hand_detected: bool
    gesture: str = None
    score: float = None
    status: str = "No hand"
    request: str = None  # filled only on the one frame where a request is accepted


def load_bundle(path=config.CLASSIFIER):
    """Only load model files you trained yourself: joblib files can run code."""
    if not path.exists():
        raise FileNotFoundError("No trained model. Run: python -m caregesture.train_model")
    bundle = joblib.load(path)
    if bundle["metadata"]["feature_version"] != FEATURE_VERSION:
        raise ValueError("Model used different features. Train it again.")
    return bundle


class Predictor:
    def __init__(self, model, threshold=config.THRESHOLD, checker=None):
        self.model, self.threshold = model, threshold
        self.checker = checker or StabilityChecker()

    def process(self, features, now=None):
        if features is None:
            self.checker.reset()
            return Result(False)
        scores = self.model.predict_proba(np.asarray(features).reshape(1, -1))[0]
        best = int(np.argmax(scores))
        label, score = str(self.model.classes_[best]), float(scores[best])
        if score < self.threshold:
            self.checker.reset()
            return Result(True, label, score, "Uncertain - rejected")
        if label == NEUTRAL:
            self.checker.reset()
            return Result(True, label, score, "Neutral - no request")
        state = self.checker.update(label, time.monotonic() if now is None else now)
        status = {"holding": f"Hold still {self.checker.count}/{self.checker.frames}",
                  "accepted": "Accepted", "sent": "Already handled - relax your hand",
                  "duplicate": "Duplicate suppressed (cooldown)"}[state]
        return Result(True, label, score, status,
                      request_for(label) if state == "accepted" else None)
