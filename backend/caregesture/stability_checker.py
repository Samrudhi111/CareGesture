"""Requires several agreeing frames and blocks repeat requests."""
from . import config


class StabilityChecker:
    def __init__(self, frames=config.STABLE_FRAMES, cooldown=config.COOLDOWN_SECONDS):
        self.frames, self.cooldown = frames, cooldown
        self.last_sent = {}
        self.reset()

    def reset(self):
        """Call on no hand, Neutral or an uncertain frame."""
        self.label, self.count, self.handled = None, 0, False

    def update(self, label, now):
        """Return 'holding', 'accepted', 'duplicate' or 'sent' for this frame."""
        if label != self.label:
            self.label, self.count, self.handled = label, 0, False
        self.count += 1
        if self.handled:
            return "sent"  # still holding the same gesture
        if self.count < self.frames:
            return "holding"
        self.handled = True
        if label in self.last_sent and now - self.last_sent[label] < self.cooldown:
            return "duplicate"
        self.last_sent[label] = now
        return "accepted"
