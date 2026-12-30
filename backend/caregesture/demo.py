"""Live demonstration. --detect-only checks webcam and landmarks before any training."""
import argparse

from . import config
from .camera import Camera, CameraError
from .feature_extractor import extract_features
from .hand_detector import HandDetector, draw_hand, show
from .predictor import Predictor, load_bundle
from .stability_checker import StabilityChecker


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--camera", type=int, default=0)
    parser.add_argument("--detect-only", action="store_true")
    parser.add_argument("--threshold", type=float, default=config.THRESHOLD)
    parser.add_argument("--frames", type=int, default=config.STABLE_FRAMES)
    parser.add_argument("--cooldown", type=float, default=config.COOLDOWN_SECONDS)
    args = parser.parse_args()
    predictor = None
    if not args.detect_only:
        predictor = Predictor(load_bundle()["model"], args.threshold,
                              StabilityChecker(args.frames, args.cooldown))

    last_request = "none"
    with HandDetector() as detector, Camera(args.camera) as camera:
        for frame in camera.frames():
            hand = detector.detect(frame)
            features = extract_features(*hand) if hand else None
            if hand:
                draw_hand(frame, hand[0])
            lines = [f"Hand: {'detected' if hand else 'not detected'}"]
            if predictor:
                result = predictor.process(features)
                if result.request:
                    last_request = result.request
                    print("REQUEST:", result.request)
                score = f"{result.score:.0%}" if result.score is not None else "-"
                lines += [f"Gesture: {result.gesture or '-'}   Score: {score}",
                          f"Status: {result.status}", f"Last request: {last_request}"]
            else:
                lines.append("Detection only - no classification")
            if show("CareGesture - demo (Q to quit)", frame, lines) == "q":
                break


if __name__ == "__main__":
    try:
        main()
    except (CameraError, FileNotFoundError, ValueError) as error:
        raise SystemExit(f"Error: {error}")
    except KeyboardInterrupt:
        print("Stopped.")
