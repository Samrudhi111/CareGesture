"""Shared paths and settings. Change values here, not inside the modules."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HAND_MODEL = ROOT / "models" / "hand_landmarker.task"
DATA_CSV = ROOT / "data" / "raw" / "samples.csv"
ARTIFACTS = ROOT / "artifacts"
CLASSIFIER = ARTIFACTS / "gesture_model.joblib"

# Demonstration values taken from the frontend; NOT medically validated.
THRESHOLD = 0.80
STABLE_FRAMES = 8
COOLDOWN_SECONDS = 30.0
