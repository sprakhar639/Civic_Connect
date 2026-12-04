import requests

from config.settings import BACKEND_INTERNAL_URL, INTERNAL_API_KEY


class BackendClient:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({
            "X-Internal-Api-Key": INTERNAL_API_KEY
        })
        self.timeout = (10, 120)

    def claim_job(self, job_id):
        response = self.session.post(
            f"{BACKEND_INTERNAL_URL}/video-jobs/{job_id}/claim",
            timeout=self.timeout,
        )
        response.raise_for_status()
        return response.json()["job"]

    def next_job(self):
        response = self.session.get(
            f"{BACKEND_INTERNAL_URL}/video-jobs/next",
            timeout=self.timeout,
        )

        if response.status_code == 204:
            return None

        response.raise_for_status()
        return response.json()["job"]

    def download_video(self, job_id, destination):
        response = self.session.get(
            f"{BACKEND_INTERNAL_URL}/video-jobs/{job_id}/file",
            stream=True,
            timeout=self.timeout,
        )

        response.raise_for_status()

        with open(destination, "wb") as target:
            for chunk in response.iter_content(chunk_size=1024 * 1024):
                if chunk:
                    target.write(chunk)

    def update_progress(self, job_id, progress):
        response = self.session.patch(
            f"{BACKEND_INTERNAL_URL}/video-jobs/{job_id}/progress",
            json={"progress": int(progress)},
            timeout=self.timeout,
        )

        response.raise_for_status()

    def submit_result(self, job_id, result):
        response = self.session.post(
            f"{BACKEND_INTERNAL_URL}/video-jobs/{job_id}/result",
            json=result,
            timeout=(10, 180),
        )

        response.raise_for_status()
        return response.json()

    def fail_job(self, job_id, message):
        response = self.session.post(
            f"{BACKEND_INTERNAL_URL}/video-jobs/{job_id}/fail",
            json={"error": str(message)[:1000]},
            timeout=self.timeout,
        )

        response.raise_for_status()