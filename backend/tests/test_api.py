"""API tests with fake models and synthetic features (test fixtures only)."""
import re
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from app.schemas.prediction import _example_features
from caregesture import config
from caregesture.gesture_mapping import LABELS

FEATURES = _example_features()


class FakeModel:
    """Returns a chosen label and score."""
    classes_ = np.array(sorted(LABELS))

    def __init__(self):
        self.set("Water", 0.94)

    def set(self, label, score):
        self.row = np.full(6, (1 - score) / 5)
        self.row[list(self.classes_).index(label)] = score

    def predict_proba(self, X):
        return np.array([self.row])


@pytest.fixture
def api(tmp_path):
    """App with a fake model and a controllable clock."""
    with TestClient(create_app(Settings(model_path=tmp_path / "none.joblib"))) as client:
        service, model, clock = client.app.state.ml, FakeModel(), [1000.0]
        service.loaded.model = service.sessions.model = model
        service.loaded.metadata = {"model_name": "Fake", "feature_version": "wrist-palm-v1"}
        service.sessions.clock = lambda: clock[0]
        client.model, client.clock = model, clock
        yield client


def predict(api, session="session-A", n=1):
    for _ in range(n):
        api.clock[0] += 0.1
        reply = api.post("/api/ml/predict", json={"session_id": session, "features": FEATURES})
        assert reply.status_code == 200, reply.text
    return reply.json()


def test_health_status_gestures_and_docs(api):
    assert api.get("/api/health").json()["prediction_ready"] is True
    status = api.get("/api/ml/status").json()
    assert (status["confidence_threshold"], status["stability_frames"],
            status["cooldown_seconds"]) == (0.8, 8, 30)
    gestures = api.get("/api/ml/gestures").json()
    assert [g["name"] for g in gestures] == LABELS
    assert [g["creates_request"] for g in gestures] == [True] * 5 + [False]
    assert api.get("/docs").status_code == 200
    assert "/api/ml/predict" in api.get("/openapi.json").json()["paths"]


def test_stable_eight_frames_then_single_request(api):
    assert predict(api, n=7)["status"] == "Hold still 7/8"
    accepted = predict(api)
    assert accepted["request"] == "Patient requests water" and accepted["request_accepted"]
    assert not predict(api)["request_accepted"]


def test_cooldown_and_reset(api):
    predict(api, n=8)
    assert api.post("/api/ml/reset", json={"session_id": "session-A"}).json()["reset"]
    assert predict(api, n=8)["status"].startswith("Duplicate")
    api.clock[0] += 31
    assert predict(api, n=8)["request_accepted"]


def test_sessions_are_independent_and_reset_is_targeted(api):
    predict(api, "session-A", 7)
    predict(api, "session-B", 7)
    api.post("/api/ml/reset", json={"session_id": "session-B"})
    assert predict(api, "session-A")["request_accepted"]
    assert predict(api, "session-B")["status"] == "Hold still 1/8"


@pytest.mark.parametrize("label,score", [("Neutral", 0.99), ("Water", 0.65)])
def test_neutral_and_uncertain_never_accept(api, label, score):
    api.model.set(label, score)
    for _ in range(20):
        assert not predict(api)["request_accepted"]


def test_no_hand_and_long_gap_restart_count(api):
    predict(api, n=7)
    reply = api.post("/api/ml/no-hand", json={"session_id": "session-A"}).json()
    assert reply["gesture"] is None and not reply["request_accepted"]
    assert predict(api, n=7)["status"] == "Hold still 7/8"
    api.clock[0] += 5
    assert predict(api)["status"] == "Hold still 1/8"


@pytest.mark.parametrize("bad", [
    FEATURES[:62], FEATURES + [0.0], [1.0] * 63, ["0"] + FEATURES[1:], [True] + FEATURES[1:]])
def test_bad_features_rejected_without_touching_state(api, bad):
    predict(api, n=7)
    reply = api.post("/api/ml/predict", json={"session_id": "session-A", "features": bad})
    assert reply.status_code == 422
    assert predict(api)["request_accepted"]


@pytest.mark.parametrize("value", ["NaN", "Infinity", "-Infinity"])
def test_non_finite_rejected(api, value):
    body = '{"session_id":"session-A","features":[%s]}' % ",".join([value] * 63)
    reply = api.post("/api/ml/predict", content=body,
                     headers={"Content-Type": "application/json"})
    assert reply.status_code == 422 and len(api.app.state.ml.sessions) == 0


def test_bad_session_id_and_version(api):
    for extra in ({"session_id": "a b"},
                  {"session_id": "session-A", "feature_version": "v2"}):
        assert api.post("/api/ml/predict",
                        json={"features": FEATURES, **extra}).status_code == 422


def test_expiry_and_session_limit(api):
    sessions = api.app.state.ml.sessions
    sessions.settings = Settings(max_sessions=1)
    predict(api)
    reply = api.post("/api/ml/predict",
                     json={"session_id": "session-B", "features": FEATURES})
    assert reply.status_code == 429
    api.clock[0] += 901
    sessions.purge()
    assert len(sessions) == 0


def test_concurrent_frames_accept_exactly_once(api):
    sessions = api.app.state.ml.sessions
    with ThreadPoolExecutor(16) as pool:
        results = list(pool.map(
            lambda _: sessions.predict("session-A", FEATURES), range(100)))
    assert sum(r.request is not None for r in results) == 1


@pytest.mark.parametrize("content", [None, b"not a model"])
def test_model_failure_reports_unavailable(tmp_path, content):
    path = tmp_path / "model.joblib"
    if content:
        path.write_bytes(content)
    with TestClient(create_app(Settings(model_path=path))) as client:
        assert client.get("/api/health").status_code == 503
        reply = client.post("/api/ml/predict",
                            json={"session_id": "session-A", "features": FEATURES})
        assert reply.status_code == 503 and str(tmp_path) not in reply.text
        assert client.get("/api/ml/status").json()["model_loaded"] is False


def test_request_contracts_are_honest(api):
    body = {"bedId": "b1", "patientRef": "PT-1", "wardId": "A", "roomNumber": "1",
            "bedNumber": "1", "requestType": "Water", "gestureType": None,
            "source": "Manual", "confidence": None}
    assert api.post("/api/requests", json=body).status_code == 501
    assert api.get("/api/requests").status_code == 501
    assert api.patch("/api/requests/x/status",
                     json={"status": "Completed", "by": "n1"}).status_code == 501
    assert api.post("/api/requests", json={**body, "confidence": 0.5}).status_code == 422


def test_cors_allows_only_configured_origin(api):
    headers = {"Access-Control-Request-Method": "POST"}
    ok = api.options("/api/ml/predict", headers={**headers, "Origin": "http://localhost:5173"})
    bad = api.options("/api/ml/predict", headers={**headers, "Origin": "http://evil.test"})
    assert ok.headers["access-control-allow-origin"] == "http://localhost:5173"
    assert "access-control-allow-origin" not in bad.headers


def test_frontend_gesture_names_match():
    source = config.ROOT.parent / "frontend" / "src" / "data" / "gestures.ts"
    if not source.exists():
        pytest.skip("frontend not present")
    assert re.findall(r"^\s+id: '(\w+)'", source.read_text("utf-8"), re.M) == LABELS


@pytest.mark.skipif(not config.CLASSIFIER.exists(), reason="trained model not present")
def test_real_model_predicts_real_heldout_rows():
    """Real artifact, real S03 rows. Eight different frames of one gesture."""
    from caregesture import dataset
    from caregesture.feature_extractor import FEATURE_NAMES
    frame = dataset.load_dataset(config.ROOT / "data" / "raw" / "heldout.csv")
    rows = frame[frame.label == "Food"][FEATURE_NAMES].to_numpy()[:8]
    with TestClient(create_app(Settings())) as client:
        assert client.get("/api/ml/status").json()["model_name"] == "RandomForest"
        for row in rows:
            reply = client.post("/api/ml/predict", json={
                "session_id": "real-model-test", "features": row.tolist()}).json()
    assert reply["gesture"] == "Food"
    assert reply["request"] == "Patient requests food", reply
