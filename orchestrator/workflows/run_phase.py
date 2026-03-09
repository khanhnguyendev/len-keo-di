"""Run a single phase through the full Gemini -> Codex -> Claude loop."""

from __future__ import annotations

import time
from pathlib import Path

from orchestrator.config import LOGS_DIR, ROOT_DIR, get_phase, resolve
from orchestrator.console import Console
from orchestrator.git_ops import safe_commit
from orchestrator.models import (
    AgentName,
    PhaseConfig,
    ReviewDecision,
    StepStatus,
    WorkflowState,
)
from orchestrator.runners.claude import run_claude_review
from orchestrator.runners.codex import run_codex, run_codex_patch
from orchestrator.runners.gemini import run_gemini
from orchestrator.state import load_state, save_state
from orchestrator.utils.time import human_duration, timestamp


def execute_phase(phase_id: int) -> bool:
    """Run one phase end-to-end. Returns True if approved."""
    phase = get_phase(phase_id)

    if not phase.enabled:
        print(f"Phase {phase_id} is disabled in config. Skipping.")
        return True

    log_file = LOGS_DIR / f"phase-{phase_id}-{timestamp()}.log"
    console = Console(log_file=log_file)

    console.separator()
    console.info(f"Starting Phase {phase.id}: {phase.name}")
    console.detail(f"Log file: {log_file}")
    console.detail(f"Max review loops: {phase.max_review_loops}")
    console.detail(f"Gemini prompt: {phase.gemini_prompt}")
    console.detail(f"Codex prompt: {phase.codex_prompt}")
    console.detail(f"UX output: {phase.ux_output}")
    console.detail(f"Review output: {phase.claude_review_output}")
    console.separator()

    state = load_state()
    state.current_phase = phase.id
    state.current_loop = 0
    state.status = "running"
    save_state(state)

    start = time.time()
    approved = False

    try:
        # Step 1: Gemini UX spec.
        approved = _run_phase_steps(phase, console, state)
    except KeyboardInterrupt:
        console.error("Interrupted by user")
        state.status = "interrupted"
        save_state(state)
    except Exception as e:
        console.error(f"Unexpected error: {e}")
        state.status = "error"
        save_state(state)
    finally:
        elapsed = time.time() - start
        console.separator()
        if approved:
            console.info(f"Phase {phase.id} completed and approved in {human_duration(elapsed)}")
            state.status = "approved"
            state.last_step = "phase_complete"
            if phase.id not in state.completed_phases:
                state.completed_phases.append(phase.id)
        else:
            console.info(f"Phase {phase.id} ended without approval after {human_duration(elapsed)}")
        save_state(state)
        console.separator()
        console.close()

    return approved


def _run_phase_steps(phase: PhaseConfig, console: Console, state: WorkflowState) -> bool:
    """Execute the steps within a phase. Returns True if approved."""

    # --- Step 1: Gemini ---
    console.separator()
    console.info("Step 1/3: Gemini UX Spec Generation")
    gemini_result = run_gemini(phase, console)
    if gemini_result.status == StepStatus.FAIL:
        return False

    _commit_step(phase, console, state,
                 files=[phase.ux_output],
                 message=f"chore(orchestrator): phase {phase.id} gemini output",
                 step_name="gemini_output")

    # --- Step 2: Codex implementation ---
    console.separator()
    console.info("Step 2/3: Codex Implementation")
    codex_result = run_codex(phase, console)
    if codex_result.status == StepStatus.FAIL:
        return False

    _commit_step(phase, console, state,
                 files=_find_changed_files(),
                 message=f"feat(phase-{phase.id}): implement {phase.name}",
                 step_name="codex_implement")

    # --- Step 3: Claude review loop ---
    console.separator()
    console.info(f"Step 3/3: Claude Review (max {phase.max_review_loops} loops)")
    for loop in range(phase.max_review_loops):
        state.current_loop = loop + 1
        save_state(state)

        is_rereview = loop > 0
        review_result = run_claude_review(phase, console, is_rereview=is_rereview)

        if review_result.status == StepStatus.FAIL:
            return False

        _commit_step(phase, console, state,
                     files=[phase.claude_review_output],
                     message=f"review(phase-{phase.id}): claude review output",
                     step_name=f"claude_review_{loop + 1}")

        decision = review_result.decision

        if decision == ReviewDecision.APPROVED:
            return True

        if decision == ReviewDecision.NO_ACTION_NEEDED:
            return True

        if decision == ReviewDecision.BLOCKED:
            console.error(f"Phase {phase.id} is blocked: {', '.join(review_result.blockers) or 'see review'}")
            return False

        if decision == ReviewDecision.CHANGES_REQUIRED:
            if loop + 1 >= phase.max_review_loops:
                console.error(f"Max review loops ({phase.max_review_loops}) reached without approval")
                return False

            # Run Codex patch.
            patch_result = run_codex_patch(phase, console, review_file=phase.claude_review_output)
            if patch_result.status == StepStatus.FAIL:
                return False

            _commit_step(phase, console, state,
                         files=_find_changed_files(),
                         message=f"fix(phase-{phase.id}): address claude review",
                         step_name=f"codex_patch_{loop + 1}")
            continue

        if decision == ReviewDecision.UNKNOWN:
            console.error("Could not determine review decision. Stopping.")
            return False

    return False


def _commit_step(
    phase: PhaseConfig,
    console: Console,
    state: WorkflowState,
    files: list[str],
    message: str,
    step_name: str,
):
    """Attempt a git commit for this step."""
    commit_hash = safe_commit(ROOT_DIR, files, message)
    if commit_hash:
        console.log(phase.id, AgentName.CODEX, StepStatus.OK,
                     f"Committed: {commit_hash}")
        state.last_commit = commit_hash
        state.last_step = step_name
        save_state(state)
    else:
        console.log(phase.id, AgentName.CODEX, StepStatus.SKIPPED,
                     "No changes to commit")


def _find_changed_files() -> list[str]:
    """Get list of changed files from git status.

    Returns paths relative to the repo root.
    """
    from orchestrator.utils.shell import run_capture
    code, output = run_capture(
        ["git", "status", "--porcelain", "-u"],
        ROOT_DIR,
    )
    if code != 0:
        return []

    files = []
    for line in output.strip().split("\n"):
        if not line.strip():
            continue
        # Format: "XY filename" or "XY filename -> newname"
        parts = line[3:].split(" -> ")
        files.append(parts[-1].strip())
    return files
