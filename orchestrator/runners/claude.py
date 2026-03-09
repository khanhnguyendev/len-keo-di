"""Claude runner — reviews implementations and writes review files.

Claude CLI interface (non-interactive):
    claude -p "prompt text" --output-format text --allowedTools "Read Glob Grep"

Claude reads files from the working directory. We pass the review prompt
as the -p argument and capture stdout to write the review file.
"""

from __future__ import annotations

import os
import time

from orchestrator.config import CLAUDE_CMD, ROOT_DIR, resolve
from orchestrator.console import Console
from orchestrator.models import AgentName, AgentResult, PhaseConfig, ReviewDecision, StepStatus
from orchestrator.parsers.status_parser import (
    extract_status_block,
    parse_blockers,
    parse_review_decision,
)
from orchestrator.utils.files import read_file, write_file
from orchestrator.utils.shell import run_streaming
from orchestrator.utils.time import human_duration


def run_claude_review(
    phase: PhaseConfig,
    console: Console,
    is_rereview: bool = False,
) -> AgentResult:
    label = "Re-reviewing patch" if is_rereview else "Reviewing implementation"
    console.log(phase.id, AgentName.CLAUDE, StepStatus.RUNNING, label)
    console.detail(f"Review output: {phase.claude_review_output}")
    console.detail(f"UX spec: {phase.ux_output}")

    for ctx in phase.context_files:
        ctx_path = resolve(ctx)
        exists = ctx_path.exists()
        console.detail(f"Context: {ctx} ({'found' if exists else 'missing'})")

    output_path = resolve(phase.claude_review_output)
    review_prompt = _build_review_prompt(phase, is_rereview)
    console.detail(f"Review prompt size: {len(review_prompt)} chars")

    cmd = [
        CLAUDE_CMD,
        "-p", review_prompt,
        "--output-format", "text",
        "--allowedTools", "Read", "Glob", "Grep", "Agent",
    ]

    console.detail(f"Command: {CLAUDE_CMD} -p <prompt> --output-format text --allowedTools Read Glob Grep Agent")

    captured_lines: list[str] = []

    def capture_and_stream(line: str):
        captured_lines.append(line)
        console.stream_line(line)

    start = time.time()
    with console.spinner(phase.id, AgentName.CLAUDE, label):
        exit_code = run_streaming(cmd, cwd=ROOT_DIR, on_line=capture_and_stream)
    elapsed = time.time() - start

    if exit_code != 0:
        console.log(phase.id, AgentName.CLAUDE, StepStatus.FAIL,
                     f"Exit code {exit_code} after {human_duration(elapsed)}")
        return AgentResult(agent=AgentName.CLAUDE, status=StepStatus.FAIL, exit_code=exit_code)

    # Write captured output to the review file.
    review_text = "".join(captured_lines).strip()
    if review_text:
        write_file(output_path, review_text + "\n")
        console.detail(f"Review file written: {len(review_text)} chars")
    else:
        console.detail("No review output captured")

    # Parse the review to determine the decision.
    status_block = extract_status_block(review_text)
    used_heuristic = status_block is None
    decision = parse_review_decision(review_text, status_block)
    blockers = parse_blockers(status_block)

    if used_heuristic:
        console.log(phase.id, AgentName.CLAUDE, StepStatus.WARN,
                     "No structured status block — using heuristic parsing")
    else:
        console.detail(f"Parsed status block: {status_block}")

    _log_decision(console, phase.id, decision, elapsed, blockers)

    return AgentResult(
        agent=AgentName.CLAUDE,
        status=StepStatus.OK if decision in (ReviewDecision.APPROVED, ReviewDecision.NO_ACTION_NEEDED) else StepStatus.WARN,
        output_file=phase.claude_review_output,
        exit_code=0,
        decision=decision,
        blockers=blockers,
        raw_status_block=status_block,
        used_heuristic=used_heuristic,
    )


def _log_decision(console: Console, phase_id: int, decision: ReviewDecision, elapsed: float, blockers: list[str]):
    dur = human_duration(elapsed)
    if decision == ReviewDecision.APPROVED:
        console.log(phase_id, AgentName.CLAUDE, StepStatus.OK, f"Phase approved ({dur})")
    elif decision == ReviewDecision.CHANGES_REQUIRED:
        console.log(phase_id, AgentName.CLAUDE, StepStatus.WARN, f"Changes required ({dur})")
        if blockers:
            for b in blockers:
                console.detail(f"Blocker: {b}")
    elif decision == ReviewDecision.BLOCKED:
        console.log(phase_id, AgentName.CLAUDE, StepStatus.FAIL,
                     f"Blocked: {', '.join(blockers) or 'see review'}")
        for b in blockers:
            console.detail(f"Blocker: {b}")
    elif decision == ReviewDecision.NO_ACTION_NEEDED:
        console.log(phase_id, AgentName.CLAUDE, StepStatus.OK, f"No action needed ({dur})")
    else:
        console.log(phase_id, AgentName.CLAUDE, StepStatus.WARN,
                     f"Could not determine decision ({dur})")


def _build_review_prompt(phase: PhaseConfig, is_rereview: bool) -> str:
    action = "Re-review" if is_rereview else "Review"

    context_refs = "\n".join(f"- {f}" for f in phase.context_files)
    ux_ref = phase.ux_output

    return (
        f"You are Claude, the Backend Design and Review Agent for the Len Keo Di project.\n\n"
        f"Read:\n{context_refs}\n- {ux_ref}\n\n"
        f"Also review the current implementation in the repository.\n\n"
        f"Task:\n{action} Codex Phase {phase.id} ({phase.name}) implementation.\n\n"
        f"Focus on:\n"
        f"- correctness and security\n"
        f"- spec alignment with docs\n"
        f"- RLS and authorization\n"
        f"- anything that could block the next phase\n\n"
        f"Output format:\n"
        f"1. Overall verdict: approve or changes required\n"
        f"2. Critical issues\n"
        f"3. Non-critical improvements\n"
        f"4. Spec mismatches\n"
        f"5. Required fixes before next phase\n\n"
        f"Also include a JSON status block at the end:\n"
        f"```json\n"
        f'{{"phase": {phase.id}, "agent": "claude", "status": "<approved|changes_required|blocked>", '
        f'"output_file": "{phase.claude_review_output}", "requires_patch": <true|false>, '
        f'"blockers": [], "next_action": "<description>"}}\n'
        f"```"
    )
