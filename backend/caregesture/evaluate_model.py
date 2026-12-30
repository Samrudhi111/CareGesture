"""Tests the SAVED model on a new CSV that was never used for training."""
import argparse
from pathlib import Path

from sklearn.metrics import classification_report

from . import config, dataset
from .feature_extractor import FEATURE_NAMES
from .gesture_mapping import LABELS
from .predictor import load_bundle
from .train_model import save_confusion


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", required=True, type=Path, help="held-out CSV")
    args = parser.parse_args()
    if args.data.resolve() == config.DATA_CSV.resolve():
        raise ValueError("This is the training file. Use newly collected data.")
    frame = dataset.load_dataset(args.data)
    predicted = load_bundle()["model"].predict(frame[FEATURE_NAMES].to_numpy())
    print(classification_report(frame.label, predicted, labels=LABELS, zero_division=0))
    print("Most confused:", save_confusion(
        frame.label, predicted, config.ARTIFACTS / "confusion_holdout.png", "Held-out data"))


if __name__ == "__main__":
    try:
        main()
    except (ValueError, FileNotFoundError) as error:
        raise SystemExit(f"Error: {error}")
