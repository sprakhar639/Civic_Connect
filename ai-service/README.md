# CivicConnect AI Service

Python worker for recorded CCTV video processing.

## Setup

1. Create and activate a virtual environment.
2. `pip install -r requirements.txt`
3. Copy `.env.example` to `.env`.
4. Set `BACKEND_INTERNAL_URL` and the same `INTERNAL_API_KEY` used by the backend.
5. Train a model using `python -m training.train`, or place trained weights at `weights/best.pt`.
6. Run `python main.py`.

## Dataset

Expected dataset structure:

```
training/dataset/
  images/train
  images/val
  images/test
  labels/train
  labels/val
  labels/test
```

Use YOLO detection labels with class IDs:

- 0 = pothole
- 1 = garbage

Review dataset licensing, class balance, camera angles, lighting and annotation quality. Keep the test split separate from training and validation.

## Processing behaviour

- Worker polls backend for queued videos.
- Backend claims a job and returns a job identifier.
- Worker downloads the video through an internal authenticated endpoint.
- Frames are sampled at `FRAME_SAMPLE_FPS`.
- YOLO tracking uses ByteTrack.
- A temporal confirmation filter requires repeated observations before creating a detection.
- Evidence crops and detection metadata are sent to the backend.
- Backend creates incidents and marks the job completed.

This is a prototype pipeline. Calibrate thresholds and evaluate false positives/false negatives before presenting detection results as reliable. Fixed-camera geolocation uses the registered camera location; it does not estimate the exact pixel-level road position.
