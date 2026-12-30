"""MediaPipe Hand Landmarker (Tasks API) wrapper."""
import time
import cv2
import mediapipe as mp
import numpy as np

from . import config

CONNECTIONS = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 5), (5, 6), (6, 7), (7, 8),
               (5, 9), (9, 10), (10, 11), (11, 12), (9, 13), (13, 14), (14, 15),
               (15, 16), (13, 17), (17, 18), (18, 19), (19, 20), (0, 17)]


class HandDetector:
    def __init__(self, model_path=config.HAND_MODEL, video=True):
        if not model_path.exists():
            raise FileNotFoundError(
                f"Missing {model_path}. Run: python -m caregesture.download_model")
        vision = mp.tasks.vision
        self.video = video
        self.last_ms = -1
        options = vision.HandLandmarkerOptions(
            # Passing bytes avoids Windows path problems with non-English folder names.
            base_options=mp.tasks.BaseOptions(model_asset_buffer=model_path.read_bytes()),
            running_mode=vision.RunningMode.VIDEO if video else vision.RunningMode.IMAGE,
            num_hands=2)
        self.landmarker = vision.HandLandmarker.create_from_options(options)

    def detect(self, frame_bgr):
        """Return (points, handedness) for the largest hand, or None if no hand."""
        rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
        image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
        if self.video:  # timestamps must strictly increase in video mode
            self.last_ms = max(self.last_ms + 1, int(time.monotonic() * 1000))
            result = self.landmarker.detect_for_video(image, self.last_ms)
        else:
            result = self.landmarker.detect(image)
        height, width = frame_bgr.shape[:2]
        hands = []
        for landmarks, side in zip(result.hand_landmarks, result.handedness):
            # Convert 0..1 values to pixels so the hand is not stretched by frame shape.
            points = np.array([(p.x * width, p.y * height, p.z * width) for p in landmarks])
            hands.append((points, side[0].category_name))
        if not hands:
            return None
        return max(hands, key=lambda h: np.linalg.norm(h[0][9] - h[0][0]))

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.landmarker.close()


def draw_hand(frame, points):
    xy = [(int(x), int(y)) for x, y, _ in points]
    for a, b in CONNECTIONS:
        cv2.line(frame, xy[a], xy[b], (180, 220, 180), 2)
    for point in xy:
        cv2.circle(frame, point, 4, (60, 60, 230), -1)



def show(window, frame, lines):
    """Display a mirrored webcam view with a clean, readable status overlay."""

    view = cv2.flip(frame, 1)

    font = cv2.FONT_HERSHEY_SIMPLEX
    font_scale = 0.75
    thickness = 2
    line_height = 38

    # Calculate overlay dimensions
    padding = 15
    text_sizes = [
        cv2.getTextSize(line, font, font_scale, thickness)[0]
        for line in lines
    ]

    panel_width = max((w for w, h in text_sizes), default=0) + 2 * padding
    panel_height = len(lines) * line_height + 2 * padding

    # Create a dark translucent background
    overlay = view.copy()

    cv2.rectangle(
        overlay,
        (0, 0),
        (min(panel_width, view.shape[1]), min(panel_height, view.shape[0])),
        (35, 35, 35),
        -1
    )

    # Blend overlay with camera feed
    cv2.addWeighted(overlay, 0.70, view, 0.30, 0, view)

    # Draw clean anti-aliased text
    for i, text in enumerate(lines):
        position = (padding, padding + 25 + i * line_height)

        cv2.putText(
            view,
            text,
            position,
            font,
            font_scale,
            (255, 255, 255),
            thickness,
            cv2.LINE_AA
        )

    cv2.imshow(window, view)

    key = cv2.waitKey(1) & 0xFF

    if cv2.getWindowProperty(window, cv2.WND_PROP_VISIBLE) < 1:
        return "q"

    return "q" if key == 27 else chr(key).lower()
