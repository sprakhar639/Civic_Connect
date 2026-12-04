import requests

from config.settings import BACKEND_INTERNAL_URL, INTERNAL_API_KEY


class BackendClient:
    def __init__(self):
        if not BACKEND_INTERNAL_URL:
            raise RuntimeError("BACKEND_INTERNAL_URL is not configured.")

        if not INTERNAL_API_KEY:
            raise RuntimeError("INTERNAL_API_KEY is not configured.")

        self.session = requests.Session()
        self.session.headers.update({
            "X-Internal-Api-Key": INTERNAL_API_KEY
        })

        self.base_url = BACKEND_INTERNAL_URL.rstrip("/")
        self.timeout = (10, 120)

    def _check_response(self, response):
        """Raise a useful error containing the backend response."""
        if response.ok:
            return

        try:
            body = response.json()
        except ValueError:
            body = response.text

        raise RuntimeError(
            f"Backend API request failed: "
            f"HTTP {response.status_code} - {body}"
        )

    def claim_job(self, job_id):
        response = self.session.post(
            f"{self.base_url}/video-jobs/{job_id}/claim",
            timeout=self.timeout,
        )

        self._check_response(response)

        data = response.json()
        return data.get("job")

    def next_job(self):
        response = self.session.get(
            f"{self.base_url}/video-jobs/next",
            timeout=self.timeout,
        )

        if response.status_code == 204:
            return None

        self._check_response(response)

        data = response.json()
        return data.get("job")

    def download_video(self, job_id, destination):
        response = self.session.get(
            f"{self.base_url}/video-jobs/{job_id}/file",
            stream=True,
            timeout=self.timeout,
        )

        self._check_response(response)

        try:
            with open(destination, "wb") as target:
                for chunk in response.iter_content(
                    chunk_size=1024 * 1024
                ):
                    if chunk:
                        target.write(chunk)
        finally:
            response.close()

    def update_progress(self, job_id, progress):
        response = self.session.patch(
            f"{self.base_url}/video-jobs/{job_id}/progress",
            json={"progress": int(progress)},
            timeout=self.timeout,
        )

        self._check_response(response)

    def submit_result(self, job_id, result):
        response = self.session.post(
            f"{self.base_url}/video-jobs/{job_id}/result",
            json=result,
            timeout=(10, 180),
        )

        self._check_response(response)
        return response.json()

    def fail_job(self, job_id, message):
        response = self.session.post(
            f"{self.base_url}/video-jobs/{job_id}/fail",
            json={"error": str(message)[:1000]},
            timeout=self.timeout,
        )

        self._check_response(response)