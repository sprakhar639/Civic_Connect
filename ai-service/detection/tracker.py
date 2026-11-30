class TrackKeyFactory:
    """Creates stable per-video keys from tracker IDs and class IDs."""
    def make(self, class_name: str, track_id: int | str) -> str:
        return f"{class_name.lower()}:{track_id}"
