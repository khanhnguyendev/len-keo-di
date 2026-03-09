"""Centralized subprocess execution with realtime streaming."""

from __future__ import annotations

import subprocess
from pathlib import Path
from typing import Callable, Optional


def run_streaming(
    cmd: list[str],
    cwd: Path,
    on_line: Optional[Callable[[str], None]] = None,
    timeout: Optional[int] = None,
) -> int:
    """Run a command with realtime stdout/stderr streaming.

    Returns the exit code. Each output line is passed to `on_line` if provided.
    """
    proc = subprocess.Popen(
        cmd,
        cwd=str(cwd),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )

    try:
        assert proc.stdout is not None
        for line in proc.stdout:
            if on_line:
                on_line(line)
        proc.wait(timeout=timeout)
    except subprocess.TimeoutExpired:
        proc.kill()
        proc.wait()
        return -1

    return proc.returncode


def run_capture(
    cmd: list[str],
    cwd: Path,
    timeout: Optional[int] = None,
) -> tuple[int, str]:
    """Run a command and capture all output. Returns (exit_code, output)."""
    result = subprocess.run(
        cmd,
        cwd=str(cwd),
        capture_output=True,
        text=True,
        timeout=timeout,
    )
    return result.returncode, result.stdout + result.stderr
