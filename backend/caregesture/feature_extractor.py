"""Turns 21 hand landmarks into 63 numbers. Used for collection AND live prediction."""
import numpy as np

FEATURE_VERSION = "wrist-palm-v1"
FEATURE_NAMES = [f"lm{i:02d}_{axis}" for i in range(21) for axis in "xyz"]
WRIST, MIDDLE_MCP = 0, 9


def extract_features(points, handedness="Right"):
    """points: (21, 3) array in pixel units. Returns 63 floats, or None if unusable.

    1. Subtract the wrist, so hand position in the picture does not matter.
    2. Divide by wrist-to-middle-knuckle length, so camera distance does not matter.
    3. Mirror left hands, so one model serves both hands.
    Rotation is deliberately kept: thumb up and thumb sideways are different.
    """
    if points is None:
        return None
    points = np.asarray(points, dtype=float)
    if points.shape != (21, 3) or not np.isfinite(points).all():
        return None
    relative = points - points[WRIST]
    scale = np.linalg.norm(relative[MIDDLE_MCP])
    if scale < 1e-6:
        return None
    relative /= scale
    if handedness == "Left":
        relative[:, 0] *= -1
    return relative.flatten()
