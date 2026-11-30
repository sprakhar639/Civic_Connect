from collections import defaultdict, deque

class TemporalConfirmation:
    """Suppresses one-frame false positives using repeated track observations."""
    def __init__(self, required_hits=3, window=8):
        self.required_hits = required_hits
        self.window = window
        self.hits = defaultdict(lambda: deque(maxlen=window))
        self.emitted = set()

    def observe(self, key: str, detected: bool = True) -> bool:
        history = self.hits[key]
        history.append(bool(detected))
        if key in self.emitted:
            return False
        if sum(history) >= self.required_hits:
            self.emitted.add(key)
            return True
        return False
