"""Writes tests/parity.json from the Python extractor (the source of truth). Random inputs only.
Run from frontend/:  ..\\backend\\.venv\\Scripts\\python scripts/make_parity_fixture.py
"""
import json
import sys
from pathlib import Path

import numpy as np

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root / "backend"))
from caregesture.feature_extractor import extract_features  # noqa: E402

rng = np.random.default_rng(0)
cases = []
for i in range(40):
    width, height = [(640, 480), (1280, 720), (480, 640), (1920, 1080)][i % 4]
    side = ["Left", "Right"][(i // 2) % 2]
    marks = rng.uniform(-0.1, 1.1, (21, 3)).round(6)
    pixels = marks * [width, height, width]
    cases.append({"width": width, "height": height, "handedness": side,
                  "landmarks": [dict(zip("xyz", map(float, p))) for p in marks],
                  "expected": extract_features(pixels, side).round(10).tolist()})
(root / "frontend" / "tests" / "parity.json").write_text(json.dumps(cases))
