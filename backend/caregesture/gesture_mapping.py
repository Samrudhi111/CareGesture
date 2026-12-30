"""Class names, patient requests and pose hints (poses follow src/data/gestures.ts).

This is the only file to change when the administrator screen configures gestures.
"""
NEUTRAL = "Neutral"

REQUESTS = {
    "Assistance": "Patient needs help",
    "Water": "Patient requests water",
    "Food": "Patient requests food",
    # The frontend's Comfort is a thumbs up meaning "I'm okay".
    "Comfort": "Patient indicates they are okay",
    "Discomfort": "Patient indicates discomfort",
    NEUTRAL: None,
}

POSES = {
    "Assistance": "Open palm, fingers spread, facing camera",
    "Water": "C shape, as if holding a glass",
    "Food": "All fingertips bunched together, pointing up",
    "Comfort": "Thumbs up",
    "Discomfort": "Closed fist, knuckles to camera, thumb tucked",
    NEUTRAL: "Relaxed resting hand, clearly visible",
}

LABELS = list(REQUESTS)


def request_for(label):
    """Return the request text, or None for Neutral or anything unknown."""
    return REQUESTS.get(label)
