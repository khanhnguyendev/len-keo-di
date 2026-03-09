from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Optional


class AgentName(str, Enum):
    GEMINI = "GEMINI"
    CODEX = "CODEX"
    CLAUDE = "CLAUDE"


class StepStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    OK = "ok"
    WARN = "warn"
    FAIL = "fail"
    SKIPPED = "skipped"


class ReviewDecision(str, Enum):
    APPROVED = "approved"
    CHANGES_REQUIRED = "changes_required"
    NO_ACTION_NEEDED = "no_action_needed"
    BLOCKED = "blocked"
    UNKNOWN = "unknown"


@dataclass
class PhaseConfig:
    id: int
    name: str
    enabled: bool
    max_review_loops: int
    gemini_prompt: str
    ux_output: str
    codex_prompt: str
    claude_review_output: str
    context_files: list[str] = field(default_factory=list)


@dataclass
class AgentResult:
    agent: AgentName
    status: StepStatus
    output_file: Optional[str] = None
    exit_code: int = 0
    decision: ReviewDecision = ReviewDecision.UNKNOWN
    blockers: list[str] = field(default_factory=list)
    raw_status_block: Optional[dict] = None
    used_heuristic: bool = False


@dataclass
class WorkflowState:
    current_phase: int = 0
    current_loop: int = 0
    last_step: str = ""
    last_commit: str = ""
    status: str = "idle"
    completed_phases: list[int] = field(default_factory=list)
