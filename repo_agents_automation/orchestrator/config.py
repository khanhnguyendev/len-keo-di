from __future__ import annotations

import json
import os
from pathlib import Path

from orchestrator.models import PhaseConfig

ROOT_DIR = Path(__file__).resolve().parent.parent
PHASE_CONFIG_PATH = ROOT_DIR / "config" / "phases.json"
STATE_FILE = ROOT_DIR / ".orchestrator-state.json"
LOGS_DIR = ROOT_DIR / "logs"

# CLI commands — override via env vars to swap agents or wrappers.
GEMINI_CMD = os.environ.get("ORCHESTRATOR_GEMINI_CMD", "gemini")
CODEX_CMD = os.environ.get("ORCHESTRATOR_CODEX_CMD", "codex")
CLAUDE_CMD = os.environ.get("ORCHESTRATOR_CLAUDE_CMD", "claude")

# Project name — used in prompts and commit messages.
PROJECT_NAME = os.environ.get("PROJECT_NAME", ROOT_DIR.name)


def load_phases() -> list[PhaseConfig]:
    with open(PHASE_CONFIG_PATH) as f:
        raw = json.load(f)

    phases = []
    for entry in raw["phases"]:
        phases.append(PhaseConfig(
            id=entry["id"],
            name=entry["name"],
            enabled=entry.get("enabled", True),
            max_review_loops=entry.get("max_review_loops", 3),
            gemini_prompt=entry["gemini_prompt"],
            ux_output=entry["ux_output"],
            codex_prompt=entry["codex_prompt"],
            claude_review_output=entry["claude_review_output"],
            context_files=entry.get("context_files", []),
        ))
    return phases


def get_phase(phase_id: int) -> PhaseConfig:
    for phase in load_phases():
        if phase.id == phase_id:
            return phase
    raise ValueError(f"Phase {phase_id} not found in config")


def resolve(rel_path: str) -> Path:
    """Resolve a path relative to the project root."""
    return ROOT_DIR / rel_path
