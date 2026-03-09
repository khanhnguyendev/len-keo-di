"""Run all enabled phases in sequence."""

from __future__ import annotations

import time

from orchestrator.config import LOGS_DIR, load_phases
from orchestrator.console import Console
from orchestrator.state import load_state, save_state
from orchestrator.utils.time import human_duration, timestamp
from orchestrator.workflows.run_phase import execute_phase


def execute_all_phases() -> bool:
    """Run all enabled phases sequentially. Returns True if all pass."""
    phases = load_phases()
    enabled = [p for p in phases if p.enabled]

    if not enabled:
        print("No enabled phases found in config.")
        return False

    log_file = LOGS_DIR / f"all-phases-{timestamp()}.log"
    console = Console(log_file=log_file)
    console.separator()
    console.info(f"Running {len(enabled)} phases: {', '.join(p.name for p in enabled)}")
    console.separator()
    console.close()

    start = time.time()
    failed_phase = None

    for phase in enabled:
        state = load_state()
        if phase.id in state.completed_phases:
            print(f"Phase {phase.id} ({phase.name}) already completed. Skipping.")
            continue

        success = execute_phase(phase.id)
        if not success:
            failed_phase = phase.id
            break

    elapsed = time.time() - start

    if failed_phase:
        print(f"\nWorkflow stopped at Phase {failed_phase} after {human_duration(elapsed)}")
        return False

    print(f"\nAll phases completed successfully in {human_duration(elapsed)}")
    return True
