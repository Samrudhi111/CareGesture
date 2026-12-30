"""Reading, writing and checking the landmark CSV."""
import csv
import re
from pathlib import Path

import numpy as np
import pandas as pd

from .feature_extractor import FEATURE_NAMES
from .gesture_mapping import LABELS

COLUMNS = ["participant_id", "session_id", "label", *FEATURE_NAMES]
MIN_PER_CLASS = 20


def valid_id(text):
    """Short codes such as P01 or S01 only, to discourage typing real names."""
    return bool(re.fullmatch(r"[PS]\d{1,3}", text))


def append_sample(path, participant, session, label, features):
    path = Path(path)
    if label not in LABELS or len(features) != len(FEATURE_NAMES):
        raise ValueError("Unknown label or wrong feature length")
    path.parent.mkdir(parents=True, exist_ok=True)
    new = not path.exists() or path.stat().st_size == 0
    with path.open("a", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        if new:
            writer.writerow(COLUMNS)
        writer.writerow([participant, session, label, *(f"{v:.6f}" for v in features)])


def load_dataset(path):
    """Return the table after checking columns, labels and values."""
    if not Path(path).exists():
        raise ValueError(f"No dataset at {path}. Collect samples first.")
    frame = pd.read_csv(path, dtype={"participant_id": str, "session_id": str})
    if list(frame.columns) != COLUMNS:
        raise ValueError("CSV columns do not match the expected format.")
    if set(frame.label) - set(LABELS):
        raise ValueError(f"Unknown labels: {set(frame.label) - set(LABELS)}")
    if not np.isfinite(frame[FEATURE_NAMES].to_numpy(float)).all():
        raise ValueError("CSV contains missing or non-numeric features.")
    return frame


def choose_groups(frame):
    """Split by participant if there are 3 or more, otherwise by participant+session."""
    if frame.participant_id.nunique() >= 3:
        return frame.participant_id.to_numpy(), "participant"
    return (frame.participant_id + "/" + frame.session_id).to_numpy(), "session"


def check_enough(frame):
    """Explain what is missing; refuse instead of producing meaningless scores."""
    groups, kind = choose_groups(frame)
    problems = []
    for label in LABELS:
        rows = (frame.label == label).to_numpy()
        count, spread = int(rows.sum()), len(set(groups[rows]))
        if count < MIN_PER_CLASS or spread < 2:
            problems.append(f"  {label}: {count} samples in {spread} {kind}(s)")
    if problems:
        raise ValueError(
            f"Not enough data. Each class needs {MIN_PER_CLASS}+ samples from 2+ "
            "sessions or participants:\n" + "\n".join(problems))
