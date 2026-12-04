import argparse
import logging
import time
from pathlib import Path

from config.settings import TEMP_DIR, POLL_INTERVAL_SECONDS
from integration.backend_client import BackendClient
from detection.video_processor import process_video


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(message)s",
)

log = logging.getLogger("civicconnect-ai")


def process_job(client, job):
    job_id = job["id"]
    suffix = Path(job["fileName"]).suffix.lower() or ".video"

    local_path = TEMP_DIR / f"{job_id.replace(':', '-')}{suffix}"

    try:
        log.info("Processing %s (%s)", job_id, job["fileName"])

        client.download_video(job_id, local_path)

        result = process_video(
            local_path,
            progress_callback=lambda progress: client.update_progress(
                job_id, progress
            ),
        )

        client.submit_result(job_id, result)

        log.info(
            "Completed %s: %s",
            job_id,
            result["summary"],
        )

    except Exception as exc:
        log.exception("Processing failed for %s", job_id)

        try:
            client.fail_job(job_id, str(exc))
        except Exception:
            log.exception("Could not report failed job")

        raise

    finally:
        local_path.unlink(missing_ok=True)


def run_continuous():
    client = BackendClient()

    log.info("CivicConnect AI worker started; polling backend queue.")

    while True:
        try:
            job = client.next_job()

            if not job:
                time.sleep(POLL_INTERVAL_SECONDS)
                continue

            process_job(client, job)

        except KeyboardInterrupt:
            log.info("Worker stopped.")
            break

        except Exception:
            log.exception("Worker error")
            time.sleep(2)


def run_single_job(job_id):
    client = BackendClient()

    log.info(
        "CivicConnect AI single-job execution started: %s",
        job_id,
    )

    job = client.claim_job(job_id)

    if not job:
        raise RuntimeError(
            f"Job not found or unavailable: {job_id}"
        )

    process_job(client, job)

    log.info(
        "Single-job execution finished: %s",
        job_id,
    )


def main():
    parser = argparse.ArgumentParser(
        description="CivicConnect AI video processing worker"
    )

    parser.add_argument(
        "--job-id",
        help="Process one specific video job and exit.",
    )

    args = parser.parse_args()

    if args.job_id:
        run_single_job(args.job_id)
    else:
        run_continuous()


if __name__ == "__main__":
    main()