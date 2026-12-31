"""Loads the trained model once, at startup, and checks it is compatible."""
import logging
import warnings
from dataclasses import dataclass

from caregesture.feature_extractor import FEATURE_NAMES, FEATURE_VERSION
from caregesture.gesture_mapping import LABELS
from caregesture.predictor import load_bundle

log = logging.getLogger("caregesture.api")


@dataclass
class LoadedModel:
    model: object = None
    metadata: dict = None
    error: str = None  # safe to show to clients

    @property
    def ready(self):
        return self.model is not None


def load_model(path):
    try:
        with warnings.catch_warnings(record=True) as caught:
            warnings.simplefilter("always")
            bundle = load_bundle(path)
        model, metadata = bundle["model"], bundle["metadata"]
        if metadata["feature_version"] != FEATURE_VERSION:
            raise ValueError("feature version")
        if sorted(map(str, model.classes_)) != sorted(LABELS):
            raise ValueError("classes")
        if model.n_features_in_ != len(FEATURE_NAMES) or not hasattr(model, "predict_proba"):
            raise ValueError("model shape")
        if any(w.category.__name__ == "InconsistentVersionWarning" for w in caught):
            raise ValueError("scikit-learn version")
        return LoadedModel(model, metadata)
    except FileNotFoundError:
        error = "Model artifact not found"
    except Exception as exc:  # any failure means "not ready", never a fake model
        log.error("Model load failed: %s", type(exc).__name__)
        error = "Model artifact is invalid or incompatible"
    log.error(error)
    return LoadedModel(error=error)
