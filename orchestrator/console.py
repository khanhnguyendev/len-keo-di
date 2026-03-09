"""Rich-powered console output with live spinners during agent runs."""

from __future__ import annotations

import threading
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path
from typing import IO, Optional

from rich.console import Console as RichConsole
from rich.live import Live
from rich.text import Text

from orchestrator.models import AgentName, StepStatus

_AGENT_STYLES = {
    AgentName.GEMINI: "cyan",
    AgentName.CODEX: "blue",
    AgentName.CLAUDE: "yellow",
}

_STATUS_CONFIG = {
    StepStatus.OK: ("green", "OK   "),
    StepStatus.WARN: ("yellow", "WARN "),
    StepStatus.FAIL: ("red", "FAIL "),
    StepStatus.RUNNING: ("white", "START"),
    StepStatus.PENDING: ("dim", "PEND "),
    StepStatus.SKIPPED: ("dim", "SKIP "),
}


class Console:
    """Orchestrator console with rich spinners and log file mirror."""

    def __init__(self, log_file: Optional[Path] = None):
        self._rich = RichConsole(highlight=False)
        self._log_fh: Optional[IO[str]] = None
        self._live: Optional[Live] = None
        self._live_lock = threading.Lock()
        self._spinner_phase: int = 0
        self._spinner_agent: AgentName = AgentName.CODEX
        self._spinner_message: str = ""
        self._line_count: int = 0

        if log_file:
            log_file.parent.mkdir(parents=True, exist_ok=True)
            self._log_fh = open(log_file, "a", encoding="utf-8")

    def close(self):
        self._stop_spinner()
        if self._log_fh:
            self._log_fh.close()
            self._log_fh = None

    # ── Public API ──────────────────────────────────────────────────────

    def log(
        self,
        phase_id: int,
        agent: AgentName,
        status: StepStatus,
        message: str,
    ):
        ts = self._ts()
        agent_style = _AGENT_STYLES.get(agent, "white")
        status_style, status_label = _STATUS_CONFIG.get(status, ("white", "???  "))

        line = Text()
        line.append(f"[{ts}] ", style="dim")
        line.append(f"PHASE {phase_id}", style="bold")
        line.append(" | ")
        line.append(f"{agent.value:<6}", style=agent_style)
        line.append(" | ")
        line.append(status_label, style=status_style)
        line.append(" | ")
        line.append(message)

        self._print(line)
        self._log_plain(f"[{ts}] PHASE {phase_id} | {agent.value:<6} | {status_label} | {message}")

    def detail(self, message: str, indent: int = 1):
        """Print an indented detail line (for verbose step info)."""
        ts = self._ts()
        prefix = "  " * indent + "→ "
        line = Text()
        line.append(f"[{ts}] ", style="dim")
        line.append(prefix, style="dim")
        line.append(message, style="dim")
        self._print(line)
        self._log_plain(f"[{ts}] {prefix}{message}")

    def info(self, message: str):
        ts = self._ts()
        line = Text()
        line.append(f"[{ts}] ", style="dim")
        line.append(message)
        self._print(line)
        self._log_plain(f"[{ts}] {message}")

    def error(self, message: str):
        ts = self._ts()
        line = Text()
        line.append(f"[{ts}] ", style="dim")
        line.append("ERROR ", style="bold red")
        line.append(message)
        self._print(line)
        self._log_plain(f"[{ts}] ERROR {message}")

    def separator(self):
        sep = Text("─" * 72, style="dim")
        self._print(sep)
        self._log_plain("─" * 72)

    @contextmanager
    def spinner(self, phase_id: int, agent: AgentName, message: str):
        """Context manager that shows a live spinner during agent execution.

        Usage:
            with console.spinner(3, AgentName.CODEX, "Implementing changes"):
                run_streaming(cmd, on_line=console.stream_line)
        """
        self._spinner_phase = phase_id
        self._spinner_agent = agent
        self._spinner_message = message
        self._line_count = 0
        self._start_spinner()
        try:
            yield
        finally:
            self._stop_spinner()

    def stream_line(self, line: str):
        """Handle a subprocess output line — update spinner and write to log."""
        self._line_count += 1

        with self._live_lock:
            if self._live is not None:
                self._live.update(self._build_spinner_renderable())

        if self._log_fh:
            self._log_fh.write(line)
            self._log_fh.flush()

    # ── Spinner internals ───────────────────────────────────────────────

    def _start_spinner(self):
        with self._live_lock:
            if self._live is not None:
                return
            self._live = Live(
                self._build_spinner_renderable(),
                console=self._rich,
                refresh_per_second=12,
                transient=True,
            )
            self._live.start()

    def _stop_spinner(self):
        with self._live_lock:
            if self._live is not None:
                self._live.stop()
                self._live = None

    def _build_spinner_renderable(self) -> Text:
        agent_style = _AGENT_STYLES.get(self._spinner_agent, "white")
        ts = self._ts()

        label = Text()
        label.append(f"[{ts}] ", style="dim")
        label.append(f"PHASE {self._spinner_phase}", style="bold")
        label.append(" | ")
        label.append(f"{self._spinner_agent.value:<6}", style=agent_style)
        label.append(" | ")
        label.append(self._spinner_message, style="white")
        if self._line_count > 0:
            label.append(f"  ({self._line_count} lines)", style="dim")

        # Prepend a spinner character.
        frames = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏"
        import time
        frame_idx = int(time.time() * 10) % len(frames)
        spinner_char = frames[frame_idx]

        result = Text()
        result.append(f"{spinner_char} ", style=agent_style)
        result.append_text(label)
        return result

    # ── Helpers ──────────────────────────────────────────────────────────

    def _print(self, renderable):
        """Print to terminal, pausing any active spinner."""
        with self._live_lock:
            if self._live is not None:
                self._live.stop()
                self._rich.print(renderable)
                self._live.start()
            else:
                self._rich.print(renderable)

    def _log_plain(self, text: str):
        if self._log_fh:
            self._log_fh.write(text + "\n")
            self._log_fh.flush()

    @staticmethod
    def _ts() -> str:
        return datetime.now().strftime("%H:%M:%S")
