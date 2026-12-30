"""No webcam needed. The random arrays below are test fixtures, NOT training data."""
import numpy as np
import pytest

from caregesture import config, dataset, train_model
from caregesture.feature_extractor import extract_features
from caregesture.gesture_mapping import LABELS, request_for
from caregesture.hand_detector import HandDetector
from caregesture.predictor import Predictor, load_bundle
from caregesture.stability_checker import StabilityChecker


def hand(seed=0):
    return np.random.default_rng(seed).uniform(10, 200, (21, 3))


def test_feature_shape_and_normalisation():
    features = extract_features(hand())
    assert features.shape == (63,)
    assert np.allclose(features[:3], 0)
    assert np.isclose(np.linalg.norm(features[27:30]), 1)
    assert np.allclose(features, extract_features(hand() * 3 + 50))


def test_left_hand_is_mirrored():
    mirrored = hand() * [-1, 1, 1]
    assert np.allclose(extract_features(hand()), extract_features(mirrored, "Left"))


@pytest.mark.parametrize("bad", [None, np.zeros((21, 3)), np.ones((5, 3)),
                                 np.full((21, 3), np.nan)])
def test_missing_or_bad_hand(bad):
    assert extract_features(bad) is None


def test_mapping():
    assert [request_for(x) for x in LABELS] == [
        "Patient needs help", "Patient requests water", "Patient requests food",
        "Patient indicates they are okay", "Patient indicates discomfort", None]


class FakeModel:
    """Test double for the decision rules only; never used by the application."""
    classes_ = np.array(LABELS)

    def __init__(self, label, score):
        self.row = np.full(6, (1 - score) / 5)
        self.row[LABELS.index(label)] = score

    def predict_proba(self, X):
        return np.array([self.row])


def run(model, frames=3, start=0.0, checker=None):
    predictor = Predictor(model, 0.8, checker or StabilityChecker(3, 10))
    return [predictor.process(np.zeros(63), start + i * 0.1) for i in range(frames)]


def test_no_hand_neutral_and_uncertain_make_no_request():
    missing = Predictor(FakeModel("Water", 0.99)).process(None)
    assert missing.gesture is None and missing.request is None
    for model in (FakeModel("Neutral", 0.99), FakeModel("Water", 0.79)):
        assert all(r.request is None for r in run(model, 20))


def test_stability_and_duplicates():
    checker = StabilityChecker(3, 10)
    model = FakeModel("Water", 0.95)
    assert [r.request for r in run(model, 6, 0, checker)] == [
        None, None, "Patient requests water", None, None, None]
    checker.reset()
    assert run(model, 3, 5, checker)[-1].status.startswith("Duplicate")
    checker.reset()
    assert run(model, 3, 20, checker)[-1].request == "Patient requests water"


def test_interruption_restarts_count():
    predictor = Predictor(FakeModel("Food", 0.95), 0.8, StabilityChecker(3, 10))
    frames = (np.zeros(63), np.zeros(63), None, np.zeros(63))
    assert all(predictor.process(x, 0).request is None for x in frames)


def test_train_load_predict(tmp_path):
    rng = np.random.default_rng(1)
    for session in ("S01", "S02"):
        for i, label in enumerate(LABELS):
            for _ in range(12):
                dataset.append_sample(tmp_path / "s.csv", "P01", session, label,
                                      i + rng.normal(0, 0.1, 63))
    metadata = train_model.train(tmp_path / "s.csv", tmp_path)
    assert metadata["split"] == "session-wise, 2 groups"
    model = load_bundle(tmp_path / config.CLASSIFIER.name)["model"]
    assert model.predict(np.full((1, 63), 2.0))[0] == "Food"
    assert model.predict_proba(np.full((1, 63), 2.0)).shape == (1, 6)
    assert (tmp_path / "confusion_matrix.png").exists()


def test_insufficient_data_is_refused(tmp_path):
    dataset.append_sample(tmp_path / "s.csv", "P01", "S01", "Water", np.zeros(63))
    with pytest.raises(ValueError, match="Not enough data"):
        train_model.train(tmp_path / "s.csv", tmp_path)


def test_ids_reject_names():
    assert dataset.valid_id("P01") and not dataset.valid_id("RAHUL")


@pytest.mark.skipif(not config.HAND_MODEL.exists(), reason="hand model not downloaded")
def test_real_detector_on_blank_frame():
    with HandDetector() as detector:
        assert detector.detect(np.zeros((480, 640, 3), np.uint8)) is None
