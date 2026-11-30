from ultralytics import YOLO
from config.settings import MODEL_PATH, CONFIDENCE_THRESHOLD, IOU_THRESHOLD

CLASS_MAP = {0: "POTHOLE", 1: "GARBAGE"}

class CivicDetector:
    def __init__(self):
        if not MODEL_PATH.exists():
            raise FileNotFoundError(
                f"YOLO weights not found at {MODEL_PATH}. Train the model and place best.pt there."
            )
        self.model = YOLO(str(MODEL_PATH))

    def track_frame(self, frame):
        results = self.model.track(
            frame,
            persist=True,
            tracker="bytetrack.yaml",
            conf=CONFIDENCE_THRESHOLD,
            iou=IOU_THRESHOLD,
            verbose=False,
        )
        output = []
        if not results:
            return output
        result = results[0]
        boxes = result.boxes
        if boxes is None:
            return output
        ids = boxes.id.int().cpu().tolist() if boxes.id is not None else list(range(len(boxes)))
        classes = boxes.cls.int().cpu().tolist()
        confs = boxes.conf.cpu().tolist()
        xyxy = boxes.xyxy.int().cpu().tolist()
        for track_id, class_id, confidence, coords in zip(ids, classes, confs, xyxy):
            issue_type = CLASS_MAP.get(class_id)
            if issue_type:
                output.append({
                    "type": issue_type,
                    "track_id": int(track_id),
                    "confidence": float(confidence),
                    "xyxy": coords,
                })
        return output
