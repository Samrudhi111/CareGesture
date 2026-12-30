"""Downloads Google's hand landmark model once."""
import urllib.request

from . import config

URL = ("https://storage.googleapis.com/mediapipe-models/hand_landmarker/"
       "hand_landmarker/float16/1/hand_landmarker.task")

if __name__ == "__main__":
    config.HAND_MODEL.parent.mkdir(parents=True, exist_ok=True)
    temporary = config.HAND_MODEL.with_suffix(".part")
    urllib.request.urlretrieve(URL, temporary)
    temporary.replace(config.HAND_MODEL)
    print("Saved", config.HAND_MODEL)
