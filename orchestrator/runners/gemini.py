"""Gemini runner — generates UX specs from phase prompts.

Gemini CLI interface (non-interactive):
    gemini -p "prompt text" -y

Gemini runs in agentic mode with -y (auto-approve tool calls). It reads
context files and writes the output file directly via its tools. The stdout
contains thinking/progress messages, not the actual spec content.

If Gemini doesn't write the file itself, we fall back to saving captured
stdout as the output.
"""

from __future__ import annotations

import os
import time

from orchestrator.config import GEMINI_CMD, ROOT_DIR, resolve
from orchestrator.console import Console
from orchestrator.models import AgentName, AgentResult, PhaseConfig, StepStatus
from orchestrator.utils.files import read_file, write_file
from orchestrator.utils.shell import run_streaming
from orchestrator.utils.time import human_duration


def run_gemini(phase: PhaseConfig, console: Console) -> AgentResult:
    prompt_path = resolve(phase.gemini_prompt)
    output_path = resolve(phase.ux_output)

    console.log(phase.id, AgentName.GEMINI, StepStatus.RUNNING, "Generating UX spec")
    console.detail(f"Prompt: {phase.gemini_prompt}")
    console.detail(f"Output: {phase.ux_output}")

    if not prompt_path.exists():
        console.log(phase.id, AgentName.GEMINI, StepStatus.FAIL,
                     f"Prompt file not found: {phase.gemini_prompt}")
        return AgentResult(agent=AgentName.GEMINI, status=StepStatus.FAIL, exit_code=1)

    prompt_text = read_file(prompt_path)
    console.detail(f"Prompt size: {len(prompt_text)} chars")

    # Build context references into the prompt.
    context_note = ""
    for ctx in phase.context_files:
        ctx_path = resolve(ctx)
        if ctx_path.exists():
            context_note += f"\nAlso read: {ctx}\n"
            console.detail(f"Context: {ctx}")
        else:
            console.detail(f"Context (missing): {ctx}")

    full_prompt = prompt_text + context_note
    full_prompt += (
        f"\n\nIMPORTANT: Write the complete UX specification content directly to "
        f"the file at path: {phase.ux_output}\n"
        f"Do NOT just describe what you will do — write the actual document content."
    )

    cmd = [
        GEMINI_CMD,
        "-p", full_prompt,
        "-y",
    ]

    console.detail(f"Command: {GEMINI_CMD} -p <prompt> -y")

    # Record output file state before running so we can detect if Gemini wrote it.
    pre_mtime = _file_mtime(output_path)

    captured_lines: list[str] = []

    def capture_and_stream(line: str):
        captured_lines.append(line)
        console.stream_line(line)

    start = time.time()
    with console.spinner(phase.id, AgentName.GEMINI, "Generating UX spec"):
        exit_code = run_streaming(cmd, cwd=ROOT_DIR, on_line=capture_and_stream)
    elapsed = time.time() - start

    if exit_code != 0:
        console.log(phase.id, AgentName.GEMINI, StepStatus.FAIL,
                     f"Exit code {exit_code} after {human_duration(elapsed)}")
        return AgentResult(agent=AgentName.GEMINI, status=StepStatus.FAIL, exit_code=exit_code)

    # Check if Gemini wrote the output file directly (agentic mode).
    post_mtime = _file_mtime(output_path)
    gemini_wrote_file = post_mtime is not None and post_mtime != pre_mtime

    if gemini_wrote_file:
        # Gemini wrote the file via its tools — don't overwrite.
        file_size = output_path.stat().st_size
        console.detail(f"Gemini wrote output file directly ({file_size} bytes)")
    else:
        # Fallback: save captured stdout as the output.
        output_content = "".join(captured_lines).strip()
        if output_content:
            write_file(output_path, output_content + "\n")
            console.detail(f"Saved captured stdout as output ({len(output_content)} chars)")
        else:
            console.log(phase.id, AgentName.GEMINI, StepStatus.WARN,
                         "No output captured and Gemini did not write file")

    # Verify output file exists and has content.
    if output_path.exists():
        final_size = output_path.stat().st_size
        console.log(phase.id, AgentName.GEMINI, StepStatus.OK,
                     f"Wrote {phase.ux_output} ({final_size} bytes, {human_duration(elapsed)})")
    else:
        console.log(phase.id, AgentName.GEMINI, StepStatus.FAIL,
                     f"Output file not created after {human_duration(elapsed)}")
        return AgentResult(agent=AgentName.GEMINI, status=StepStatus.FAIL, exit_code=1)

    return AgentResult(
        agent=AgentName.GEMINI,
        status=StepStatus.OK,
        output_file=phase.ux_output,
        exit_code=0,
    )


def _file_mtime(path):
    """Return file mtime or None if file doesn't exist."""
    try:
        return os.path.getmtime(path)
    except OSError:
        return None
