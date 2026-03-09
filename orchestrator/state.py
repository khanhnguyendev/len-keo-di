"""Persistent workflow state for resume support."""

from __future__ import annotations

import json
from pathlib import Path

from orchestrator.config import STATE_FILE
from orchestrator.models import WorkflowState


def load_state() -> WorkflowState:
    if not STATE_FILE.exists():
        return WorkflowState()
    try:
        raw = json.loads(STATE_FILE.read_text(encoding="utf-8"))
        return WorkflowState(
            current_phase=raw.get("current_phase", 0),
            current_loop=raw.get("current_loop", 0),
            last_step=raw.get("last_step", ""),
            last_commit=raw.get("last_commit", ""),
            status=raw.get("status", "idle"),
            completed_phases=raw.get("completed_phases", []),
        )
    except (json.JSONDecodeError, KeyError):
        return WorkflowState()


def save_state(state: WorkflowState):
    data = {
        "current_phase": state.current_phase,
        "current_loop": state.current_loop,
        "last_step": state.last_step,
        "last_commit": state.last_commit,
        "status": state.status,
        "completed_phases": state.completed_phases,
    }
    STATE_FILE.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def clear_state():
    if STATE_FILE.exists():
        STATE_FILE.unlink()
