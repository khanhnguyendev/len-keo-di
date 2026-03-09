"""Gemini runner — generates UX specs from phase prompts.

Gemini CLI interface (non-interactive):
    gemini -p "prompt text" --output-format text

Gemini reads from the current working directory. We pass the prompt file
content as the -p argument and pipe stdout to the output file.
"""

from __future__ import annotations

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

    if not prompt_path.exists():
        console.log(phase.id, AgentName.GEMINI, StepStatus.FAIL,
                     f"Prompt file not found: {phase.gemini_prompt}")
        return AgentResult(agent=AgentName.GEMINI, status=StepStatus.FAIL, exit_code=1)

    prompt_text = read_file(prompt_path)

    # Build context references into the prompt.
    context_note = ""
    for ctx in phase.context_files:
        ctx_path = resolve(ctx)
        if ctx_path.exists():
            context_note += f"\nAlso read: {ctx}\n"

    full_prompt = prompt_text + context_note
    full_prompt += f"\n\nWrite your complete output. It will be saved to {phase.ux_output}."

    cmd = [
        GEMINI_CMD,
        "-p", full_prompt,
        "-y",
    ]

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

    # Write captured output to the UX output file.
    output_content = "".join(captured_lines).strip()
    if output_content:
        write_file(output_path, output_content + "\n")

    console.log(phase.id, AgentName.GEMINI, StepStatus.OK,
                 f"Wrote {phase.ux_output} ({human_duration(elapsed)})")
    return AgentResult(
        agent=AgentName.GEMINI,
        status=StepStatus.OK,
        output_file=phase.ux_output,
        exit_code=0,
    )
