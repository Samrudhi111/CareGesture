"""Webcam access. Frames stay in memory only; nothing is ever written to disk."""
import sys
import cv2


class CameraError(RuntimeError):
    pass


class Camera:
    def __init__(self, index=0):
        self.index = index
        self.capture = None

    def __enter__(self):
        # DirectShow opens faster and more reliably on most Windows laptops.
        backend = cv2.CAP_DSHOW if sys.platform == "win32" else cv2.CAP_ANY
        self.capture = cv2.VideoCapture(self.index, backend)
        if not self.capture.isOpened():
            self.capture.release()
            raise CameraError(
                f"Could not open webcam {self.index}. Close other apps using it, check "
                "Windows camera privacy settings, or try --camera 1.")
        return self

    def frames(self):
        """Yield BGR frames until the camera stops responding."""
        failures = 0
        while failures < 30:
            ok, frame = self.capture.read()
            if not ok:
                failures += 1
                cv2.waitKey(30)
                continue
            failures = 0
            yield frame
        raise CameraError("The webcam stopped sending frames.")

    def __exit__(self, *exc):
        self.capture.release()
        cv2.destroyAllWindows()
