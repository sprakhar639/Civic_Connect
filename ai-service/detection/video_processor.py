import base64
import cv2
from detection.detector import CivicDetector
from incidents.incident_manager import IncidentManager
from config.settings import FRAME_SAMPLE_FPS, MAX_EVIDENCE_PER_VIDEO

def process_video(video_path, progress_callback=None):
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise RuntimeError("OpenCV could not open the uploaded video.")

    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    duration = frame_count / fps if frame_count else 0
    stride = max(1, round(fps / max(FRAME_SAMPLE_FPS, 0.1)))
    detector = CivicDetector()
    manager = IncidentManager()
    frame_index = 0
    analyzed = 0

    try:
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            if frame_index % stride == 0:
                timestamp = frame_index / fps
                for detection in detector.track_frame(frame):
                    manager.observe(detection, frame, timestamp, cv2)
                analyzed += 1
                if progress_callback and frame_count:
                    progress_callback(min(95, int(frame_index / frame_count * 95)))
            frame_index += 1
    finally:
        cap.release()

    confirmed = manager.results()
    confirmed.sort(key=lambda item: item["confidence"], reverse=True)
    confirmed = confirmed[:MAX_EVIDENCE_PER_VIDEO]

    detections = []
    for item in confirmed:
        seconds = item["frame_seconds"]
        mm, ss = divmod(int(seconds), 60)
        detections.append({
            "type": item["type"],
            "confidence": round(item["confidence"], 4),
            "trackKey": item["key"],
            "frameTime": f"{mm:02d}:{ss:02d}",
            "evidenceBase64": base64.b64encode(item["evidence"]).decode("ascii") if item["evidence"] else None,
        })

    summary = {
        "potholes": sum(d["type"] == "POTHOLE" for d in detections),
        "garbage": sum(d["type"] == "GARBAGE" for d in detections),
        "framesAnalyzed": analyzed,
        "durationSeconds": round(duration, 2),
    }
    return {"summary": summary, "detections": detections}
