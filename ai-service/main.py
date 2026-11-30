import logging
import time
from pathlib import Path
from config.settings import TEMP_DIR, POLL_INTERVAL_SECONDS
from integration.backend_client import BackendClient
from detection.video_processor import process_video

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("civicconnect-ai")

def main():
    client = BackendClient()
    log.info("CivicConnect AI worker started; polling backend queue.")
    while True:
        job = None
        try:
            job = client.next_job()
            if not job:
                time.sleep(POLL_INTERVAL_SECONDS)
                continue

            job_id = job["id"]
            suffix = Path(job["fileName"]).suffix.lower() or ".video"
            local_path = TEMP_DIR / f"{job_id.replace(':', '-')}{suffix}"
            log.info("Processing %s (%s)", job_id, job["fileName"])

            client.download_video(job_id, local_path)
            result = process_video(
                local_path,
                progress_callback=lambda progress: client.update_progress(job_id, progress),
            )
            client.submit_result(job_id, result)
            log.info("Completed %s: %s", job_id, result["summary"])
        except KeyboardInterrupt:
            break
        except Exception as exc:
            log.exception("Worker error")
            if job:
                try:
                    client.fail_job(job["id"], str(exc))
                except Exception:
                    log.exception("Could not report failed job")
            time.sleep(2)
        finally:
            if "local_path" in locals() and local_path.exists():
                local_path.unlink(missing_ok=True)
                del local_path

if __name__ == "__main__":
    main()
