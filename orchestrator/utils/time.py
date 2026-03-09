"""Time utilities for the orchestrator."""

from __future__ import annotations

from datetime import datetime


def timestamp() -> str:
    return datetime.now().strftime("%Y%m%d-%H%M%S")


def human_duration(seconds: float) -> str:
    if seconds < 60:
        return f"{seconds:.1f}s"
    minutes = int(seconds // 60)
    secs = int(seconds % 60)
    return f"{minutes}m{secs}s"
