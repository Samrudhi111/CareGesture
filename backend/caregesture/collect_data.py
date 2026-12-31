"""Interactive sample collection. Saves landmark numbers only, never images."""
import argparse
import time
from pathlib import Path
from collections import Counter

from . import config, dataset
from .camera import Camera, CameraError
from .feature_extractor import extract_features
from .gesture_mapping import LABELS, POSES
from .hand_detector import HandDetector, draw_hand, show

INTERVAL = 0.25  # seconds between samples, so saved frames are not near-identical


def ask(prompt):
    while True:
        value = input(prompt).strip().upper()
        if dataset.valid_id(value):
            return value
        print("Use a code like P01 (participant) or S01 (session), never a real name.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--camera", type=int, default=0)
    parser.add_argument(
        "--output",
        type=Path,
        default=config.DATA_CSV,
        help="CSV file where collected samples will be saved"
    )
    args = parser.parse_args()
    if input("Has this participant consented? (yes/no): ").strip().lower() != "yes":
        return
    participant, session = ask("Participant ID (e.g. P01): "), ask("Session ID (e.g. S01): ")

    counts = Counter()
    if args.output.exists():
        old = dataset.load_dataset(args.output)
        mine = old[(old.participant_id == participant) & (old.session_id == session)]
        counts.update(mine.label)

    label, recording, last = LABELS[0], False, 0.0
    with HandDetector() as detector, Camera(args.camera) as camera:
        for frame in camera.frames():
            hand = detector.detect(frame)
            if hand:
                features = extract_features(*hand)
                draw_hand(frame, hand[0])
                if recording and features is not None and time.monotonic() - last >= INTERVAL:
                    dataset.append_sample(args.output, participant, session, label, features)
                    counts[label] += 1
                    last = time.monotonic()
            key = show("CareGesture - collect", frame, [
                f"{LABELS.index(label) + 1}. {label}: {POSES[label]}",
                f"Samples: {counts[label]}   {'RECORDING' if recording else 'PAUSED'}",
                "Hand detected" if hand else "No hand - nothing is saved",
                "1-6 gesture | SPACE record/pause | Q quit"])
            if key == "q":
                break
            if key == " ":
                recording = not recording
            elif key in "123456":
                label, recording = LABELS[int(key) - 1], False
    print("Saved counts for this session:", dict(counts))


if __name__ == "__main__":
    try:
        main()
    except (CameraError, FileNotFoundError, ValueError) as error:
        raise SystemExit(f"Error: {error}")
    except KeyboardInterrupt:
        print("Stopped.")
