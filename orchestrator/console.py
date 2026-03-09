"""Compact, colorized console output for the orchestrator."""

from __future__ import annotations

import sys
from datetime import datetime
from pathlib import Path
from typing import IO, Optional

from orchestrator.models import AgentName, StepStatus

# ANSI colors
_RESET = "\033[0m"
_BOLD = "\033[1m"
_DIM = "\033[2m"
_RED = "\033[31m"
_GREEN = "\033[32m"
_YELLOW = "\033[33m"
_BLUE = "\033[34m"
_CYAN = "\033[36m"
_WHITE = "\033[37m"

_AGENT_COLORS = {
    AgentName.GEMINI: _CYAN,
    AgentName.CODEX: _BLUE,
    AgentName.CLAUDE: _YELLOW,
}

_STATUS_STYLES = {
    StepStatus.OK: (_GREEN, "OK   "),
    StepStatus.WARN: (_YELLOW, "WARN "),
    StepStatus.FAIL: (_RED, "FAIL "),
    StepStatus.RUNNING: (_WHITE, "START"),
    StepStatus.PENDING: (_DIM, "PEND "),
    StepStatus.SKIPPED: (_DIM, "SKIP "),
}


class Console:
    """Thread-safe-ish console logger with optional file mirror."""

    def __init__(self, log_file: Optional[Path] = None):
        self._log_fh: Optional[IO[str]] = None
        if log_file:
            log_file.parent.mkdir(parents=True, exist_ok=True)
            self._log_fh = open(log_file, "a", encoding="utf-8")

    def close(self):
        if self._log_fh:
            self._log_fh.close()
            self._log_fh = None

    def log(
        self,
        phase_id: int,
        agent: AgentName,
        status: StepStatus,
        message: str,
    ):
        ts = datetime.now().strftime("%H:%M:%S")
        agent_color = _AGENT_COLORS.get(agent, _WHITE)
        status_color, status_label = _STATUS_STYLES.get(status, (_WHITE, "???  "))

        colored = (
            f"{_DIM}[{ts}]{_RESET} "
            f"{_BOLD}PHASE {phase_id}{_RESET} | "
            f"{agent_color}{agent.value:<6}{_RESET} | "
            f"{status_color}{status_label}{_RESET} | "
            f"{message}"
        )
        plain = f"[{ts}] PHASE {phase_id} | {agent.value:<6} | {status_label} | {message}"

        print(colored, flush=True)
        if self._log_fh:
            self._log_fh.write(plain + "\n")
            self._log_fh.flush()

    def info(self, message: str):
        ts = datetime.now().strftime("%H:%M:%S")
        print(f"{_DIM}[{ts}]{_RESET} {message}", flush=True)
        if self._log_fh:
            self._log_fh.write(f"[{ts}] {message}\n")
            self._log_fh.flush()

    def error(self, message: str):
        ts = datetime.now().strftime("%H:%M:%S")
        print(f"{_DIM}[{ts}]{_RESET} {_RED}{_BOLD}ERROR{_RESET} {message}", flush=True)
        if self._log_fh:
            self._log_fh.write(f"[{ts}] ERROR {message}\n")
            self._log_fh.flush()

    def separator(self):
        line = f"{_DIM}{'─' * 72}{_RESET}"
        print(line, flush=True)
        if self._log_fh:
            self._log_fh.write("─" * 72 + "\n")
            self._log_fh.flush()

    def stream_line(self, line: str):
        """Write a subprocess output line to both stdout and log file."""
        sys.stdout.write(line)
        sys.stdout.flush()
        if self._log_fh:
            self._log_fh.write(line)
            self._log_fh.flush()
