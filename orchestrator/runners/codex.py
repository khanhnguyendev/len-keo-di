"""Codex runner — implements features or applies review patches.

Codex CLI interface (non-interactive):
    codex exec "prompt text" --full-auto -C /path/to/project

Codex works on the filesystem directly. We pass the prompt as a positional
argument to `codex exec`. It modifies files in-place.
"""

from __future__ import annotations

import time

from orchestrator.config import CODEX_CMD, ROOT_DIR, resolve
from orchestrator.console import Console
from orchestrator.models import AgentName, AgentResult, PhaseConfig, StepStatus
from orchestrator.utils.files import read_file
from orchestrator.utils.shell import run_streaming
from orchestrator.utils.time import human_duration


def run_codex(
    phase: PhaseConfig,
    console: Console,
    extra_context: list[str] | None = None,
) -> AgentResult:
    console.log(phase.id, AgentName.CODEX, StepStatus.RUNNING,
                 "Implementing backend/frontend changes")
    console.detail(f"Prompt: {phase.codex_prompt}")
    console.detail(f"Working dir: {ROOT_DIR}")

    prompt_path = resolve(phase.codex_prompt)
    if not prompt_path.exists():
        console.log(phase.id, AgentName.CODEX, StepStatus.FAIL,
                     f"Prompt file not found: {phase.codex_prompt}")
        return AgentResult(agent=AgentName.CODEX, status=StepStatus.FAIL, exit_code=1)

    prompt_text = read_file(prompt_path)
    console.detail(f"Prompt size: {len(prompt_text)} chars")

    # Append UX spec content if it exists.
    ux_path = resolve(phase.ux_output)
    if ux_path.exists():
        ux_content = read_file(ux_path)
        prompt_text += f"\n\n--- UX Specification ---\n{ux_content}"
        console.detail(f"UX spec appended: {phase.ux_output} ({len(ux_content)} chars)")
    else:
        console.detail(f"UX spec not found: {phase.ux_output}")

    # Append extra context (e.g., review file for patch mode).
    for ctx in (extra_context or []):
        ctx_path = resolve(ctx)
        if ctx_path.exists():
            ctx_content = read_file(ctx_path)
            prompt_text += f"\n\n--- Context: {ctx} ---\n{ctx_content}"
            console.detail(f"Context appended: {ctx} ({len(ctx_content)} chars)")
        else:
            console.detail(f"Context not found: {ctx}")

    console.detail(f"Total prompt size: {len(prompt_text)} chars")
    console.detail(f"Command: {CODEX_CMD} exec <prompt> --full-auto -C {ROOT_DIR}")

    cmd = [
        CODEX_CMD, "exec",
        prompt_text,
        "--full-auto",
        "-C", str(ROOT_DIR),
    ]

    start = time.time()
    with console.spinner(phase.id, AgentName.CODEX, "Implementing changes"):
        exit_code = run_streaming(cmd, cwd=ROOT_DIR, on_line=console.stream_line)
    elapsed = time.time() - start

    if exit_code != 0:
        console.log(phase.id, AgentName.CODEX, StepStatus.FAIL,
                     f"Exit code {exit_code} after {human_duration(elapsed)}")
        return AgentResult(agent=AgentName.CODEX, status=StepStatus.FAIL, exit_code=exit_code)

    console.log(phase.id, AgentName.CODEX, StepStatus.OK,
                 f"Changes applied ({human_duration(elapsed)})")
    return AgentResult(agent=AgentName.CODEX, status=StepStatus.OK, exit_code=0)


def run_codex_patch(
    phase: PhaseConfig,
    console: Console,
    review_file: str,
) -> AgentResult:
    """Run Codex in patch mode — apply fixes from a Claude review."""
    console.log(phase.id, AgentName.CODEX, StepStatus.RUNNING,
                 "Applying patch from review")
    console.detail(f"Review file: {review_file}")
    return run_codex(phase, console, extra_context=[review_file])
