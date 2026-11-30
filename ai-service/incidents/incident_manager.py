from collections import defaultdict
from detection.temporal_filter import TemporalConfirmation
from detection.tracker import TrackKeyFactory

class IncidentManager:
    def __init__(self):
        self.confirmation = TemporalConfirmation(required_hits=3, window=8)
        self.key_factory = TrackKeyFactory()
        self.best = {}
        self.confirmed = set()

    def observe(self, detection, frame, frame_seconds, cv2, max_evidence=True):
        key = self.key_factory.make(detection["type"], detection["track_id"])
        current = self.best.get(key)
        if current is None or detection["confidence"] > current["confidence"]:
            x1, y1, x2, y2 = detection["xyxy"]
            height, width = frame.shape[:2]
            x1, y1 = max(0, x1), max(0, y1)
            x2, y2 = min(width, x2), min(height, y2)
            crop = frame[y1:y2, x1:x2]
            image = crop if crop.size else frame
            max_width = 640
            if image.shape[1] > max_width:
                scale = max_width / image.shape[1]
                image = cv2.resize(image, (max_width, max(1, int(image.shape[0] * scale))))
            ok, encoded = cv2.imencode(".jpg", image, [int(cv2.IMWRITE_JPEG_QUALITY), 60])
            evidence = encoded.tobytes() if ok else b""
            self.best[key] = {
                "key": key, "type": detection["type"], "confidence": detection["confidence"],
                "frame_seconds": frame_seconds, "evidence": evidence,
            }

        if self.confirmation.observe(key):
            self.confirmed.add(key)
            return self.best[key]
        return None

    def results(self):
        return [self.best[key] for key in self.confirmed if key in self.best]
