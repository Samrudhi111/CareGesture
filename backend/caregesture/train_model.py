"""Compares KNN, SVM and Random Forest using group-wise cross-validation."""
import argparse
import json
from datetime import datetime, timezone

import joblib
import matplotlib
import numpy as np
import sklearn
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, confusion_matrix, ConfusionMatrixDisplay
from sklearn.model_selection import GroupKFold, LeaveOneGroupOut
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

from . import config, dataset
from .feature_extractor import FEATURE_NAMES, FEATURE_VERSION
from .gesture_mapping import LABELS

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402


def build_models():
    """Pipelines fit the scaler on training rows only, so test data cannot leak."""
    return {
        "KNN": make_pipeline(StandardScaler(), KNeighborsClassifier(5, weights="distance")),
        # Calibration turns SVM outputs into scores between 0 and 1.
        "SVM": make_pipeline(StandardScaler(), CalibratedClassifierCV(
            SVC(C=10, gamma="scale"), ensemble=False, cv=5)),
        "RandomForest": RandomForestClassifier(200, random_state=42),
    }


def save_confusion(truth, predicted, path, title):
    """Save the matrix image and return the most confused (true, predicted, count)."""
    matrix = confusion_matrix(truth, predicted, labels=LABELS)
    ConfusionMatrixDisplay(matrix, display_labels=LABELS).plot(xticks_rotation=45, cmap="Blues")
    plt.title(title)
    plt.tight_layout()
    path.parent.mkdir(parents=True, exist_ok=True)
    plt.savefig(path, dpi=150)
    plt.close()
    pairs = [(a, b, int(matrix[i, j])) for i, a in enumerate(LABELS)
             for j, b in enumerate(LABELS) if i != j and matrix[i, j]]
    return sorted(pairs, key=lambda p: -p[2])[:5]


def train(csv_path=config.DATA_CSV, output=config.ARTIFACTS):
    frame = dataset.load_dataset(csv_path)
    dataset.check_enough(frame)
    X, y = frame[FEATURE_NAMES].to_numpy(), frame.label.to_numpy().astype(str)
    groups, kind = dataset.choose_groups(frame)
    count = len(set(groups))
    splitter = LeaveOneGroupOut() if count <= 10 else GroupKFold(5)

    results, predictions = {}, {}
    for name, model in build_models().items():
        predicted = np.empty(len(y), dtype=y.dtype)
        for train_rows, test_rows in splitter.split(X, y, groups):
            if set(y[train_rows]) != set(LABELS):
                raise ValueError("A training split is missing a class. Record all six "
                                 "gestures in every session.")
            model.fit(X[train_rows], y[train_rows])
            predicted[test_rows] = model.predict(X[test_rows])
        predictions[name] = predicted
        results[name] = classification_report(
            y, predicted, labels=LABELS, output_dict=True, zero_division=0)
        macro = results[name]["macro avg"]
        accuracy = float(np.mean(predicted == y))
        results[name]["accuracy"] = accuracy
        print(f"{name:13} accuracy {accuracy:.3f}  precision {macro['precision']:.3f}"
              f"  recall {macro['recall']:.3f}  F1 {macro['f1-score']:.3f}")

    best = max(results, key=lambda n: results[n]["macro avg"]["f1-score"])
    confused = save_confusion(y, predictions[best], output / "confusion_matrix.png",
                              f"{best}, split by {kind}")
    metadata = {
        "model_name": best, "labels": LABELS, "feature_version": FEATURE_VERSION,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "libraries": {"scikit-learn": sklearn.__version__, "numpy": np.__version__,
                      "joblib": joblib.__version__},
        "split": f"{kind}-wise, {count} groups", "samples": len(y),
        "metrics": results, "most_confused": confused,
    }
    model = build_models()[best].fit(X, y)  # final model uses all collected rows
    joblib.dump({"model": model, "metadata": metadata}, output / config.CLASSIFIER.name)
    (output / "metadata.json").write_text(json.dumps(metadata, indent=2))
    print(f"\nBest: {best}. Most confused (true, predicted, count): {confused or 'none'}")
    return metadata


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", default=config.DATA_CSV)
    try:
        train(parser.parse_args().data)
    except ValueError as error:
        raise SystemExit(f"Error: {error}")
