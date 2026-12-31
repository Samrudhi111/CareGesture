"""One Predictor per patient/device session, safe under concurrent requests."""
import threading
import time
from contextlib import contextmanager

from app.core.exceptions import APIError
from caregesture.predictor import Predictor
from caregesture.stability_checker import StabilityChecker


class Session:
    def __init__(self, predictor, now):
        self.predictor = predictor
        self.lock = threading.Lock()
        self.used = now
        self.last_frame = None


class SessionManager:
    def __init__(self, model, settings, clock=time.monotonic):
        self.model, self.settings, self.clock = model, settings, clock
        self._sessions = {}
        self._lock = threading.Lock()  # guards the dictionary only

    def _purge(self, now):
        expired = [key for key, s in self._sessions.items()
                   if now - s.used > self.settings.session_ttl]
        for key in expired:
            del self._sessions[key]

    def purge(self):
        with self._lock:
            self._purge(self.clock())

    def __len__(self):
        with self._lock:
            return len(self._sessions)

    def _get(self, session_id, create):
        with self._lock:
            now = self.clock()
            self._purge(now)
            session = self._sessions.get(session_id)
            if session is None and create:
                # Refuse new sessions rather than evict one and lose its cooldown.
                if len(self._sessions) >= self.settings.max_sessions:
                    raise APIError(429, "too_many_sessions", "Session limit reached")
                checker = StabilityChecker(self.settings.stable_frames, self.settings.cooldown)
                session = Session(
                    Predictor(self.model, self.settings.threshold, checker), now)
                self._sessions[session_id] = session
            if session:
                session.used = now
            return session

    @contextmanager
    def _locked(self, session_id, create):
        session = self._get(session_id, create)
        if session is None:
            yield None
        else:
            with session.lock:
                yield session

    def predict(self, session_id, features):
        with self._locked(session_id, create=True) as s:
            now = self.clock()
            # Frames far apart are not "consecutive": start the count again.
            if s.last_frame is not None and now - s.last_frame > self.settings.max_frame_gap:
                s.predictor.checker.reset()
            s.last_frame = now
            return s.predictor.process(features, now)

    def no_hand(self, session_id):
        with self._locked(session_id, create=False) as s:
            if s:
                s.predictor.process(None)

    def reset(self, session_id):
        """Clear the stability count. Cooldown is kept so reset cannot cause repeats."""
        with self._locked(session_id, create=False) as s:
            if s:
                s.predictor.checker.reset()
            return s is not None
