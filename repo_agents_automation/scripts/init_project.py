#!/usr/bin/env python3
"""Bootstrap a new project from a brainstorm idea.

This script takes your idea and uses Claude to generate:
  - PRD (Product Requirements Document)
  - Architecture doc
  - System design
  - Database schema
  - API spec
  - UX flow
  - Phase breakdown with Gemini + Codex prompts
  - phases.json config

Usage:
    python scripts/init_project.py --idea "A collaborative trip planner app"
    python scripts/init_project.py --idea-file my_idea.txt
    python scripts/init_project.py --idea "..." --phases 5
    python scripts/init_project.py --idea "..." --stack "Next.js + Supabase"
"""

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from orchestrator.config import CLAUDE_CMD, PROJECT_NAME
from orchestrator.utils.files import read_file, write_file
from orchestrator.utils.shell import run_capture

DOCS_DIR = ROOT / "docs"

# ── Document generation specs ───────────────────────────────────────────

_DOCS_TO_GENERATE = [
    {
        "path": "docs/01-product/PRD.md",
        "instruction": (
            "Write a comprehensive Product Requirements Document (PRD).\n"
            "Include: project overview, target users, core features (prioritized), "
            "user stories, success metrics, constraints, and out-of-scope items.\n"
            "Be specific and actionable — this is the single source of truth."
        ),
    },
    {
        "path": "docs/01-product/UX_FLOW.md",
        "instruction": (
            "Write the complete UX flow document.\n"
            "Include: user journey maps, screen-by-screen flow, navigation structure, "
            "key interactions, error states, empty states, and mobile considerations.\n"
            "Reference features from the PRD."
        ),
    },
    {
        "path": "docs/02-engineering/ARCHITECTURE.md",
        "instruction": (
            "Write the architecture document.\n"
            "Include: tech stack choices with rationale, high-level system diagram, "
            "folder structure, key design patterns, authentication strategy, "
            "deployment architecture, and third-party integrations."
        ),
    },
    {
        "path": "docs/02-engineering/SYSTEM_DESIGN.md",
        "instruction": (
            "Write the system design document.\n"
            "Include: component breakdown, data flow diagrams, state management strategy, "
            "real-time features (if any), caching strategy, error handling patterns, "
            "and scalability considerations."
        ),
    },
    {
        "path": "docs/02-engineering/DATABASE_SCHEMA.md",
        "instruction": (
            "Write the complete database schema document.\n"
            "Include: all tables with columns/types/constraints, relationships (ERD), "
            "indexes, RLS policies (if using Supabase/Postgres), migration strategy, "
            "and seed data examples.\n"
            "Use SQL DDL where appropriate."
        ),
    },
    {
        "path": "docs/02-engineering/API_SPEC.md",
        "instruction": (
            "Write the API specification document.\n"
            "Include: all endpoints grouped by domain, request/response schemas, "
            "authentication requirements, error codes, rate limiting, "
            "and validation rules.\n"
            "Use a clear format (REST or RPC style as appropriate)."
        ),
    },
]


def main():
    parser = argparse.ArgumentParser(description="Bootstrap project from an idea")
    parser.add_argument("--idea", type=str, help="Your project idea (1-2 paragraphs)")
    parser.add_argument("--idea-file", type=str, help="File containing your idea")
    parser.add_argument("--phases", type=int, default=5, help="Number of implementation phases (default: 5)")
    parser.add_argument("--stack", type=str, default="", help="Tech stack preference (e.g. 'Next.js + Supabase')")
    parser.add_argument("--skip-docs", action="store_true", help="Skip doc generation, only generate phases")
    args = parser.parse_args()

    # Get the idea text.
    if args.idea_file:
        idea = Path(args.idea_file).read_text(encoding="utf-8").strip()
    elif args.idea:
        idea = args.idea.strip()
    else:
        print("Error: provide --idea or --idea-file")
        sys.exit(1)

    print(f"Project: {PROJECT_NAME}")
    print(f"Phases: {args.phases}")
    if args.stack:
        print(f"Stack: {args.stack}")
    print(f"Idea: {idea[:120]}{'...' if len(idea) > 120 else ''}")
    print()

    # Create directory structure.
    _create_dirs()

    if not args.skip_docs:
        # Generate each doc using Claude.
        for i, doc_spec in enumerate(_DOCS_TO_GENERATE, 1):
            print(f"[{i}/{len(_DOCS_TO_GENERATE)}] Generating {doc_spec['path']}...")
            _generate_doc(idea, doc_spec, args.stack)
            print(f"  Done: {doc_spec['path']}")

    # Generate phase breakdown and prompts.
    print(f"\nGenerating {args.phases}-phase breakdown and agent prompts...")
    _generate_phases(idea, args.phases, args.stack)

    print("\nProject initialized! Next steps:")
    print("  1. Review generated docs in docs/")
    print("  2. Review phases in config/phases.json")
    print("  3. Review prompts in docs/prompts/")
    print("  4. Run: python scripts/run_phase.py --phase 1")
    print("  5. Or run all: python scripts/run_all_phases.py")


def _create_dirs():
    dirs = [
        "docs/01-product",
        "docs/02-engineering",
        "docs/03-ux",
        "docs/04-reviews",
        "docs/prompts/codex",
        "docs/prompts/gemini",
        "config",
        "logs",
    ]
    for d in dirs:
        (ROOT / d).mkdir(parents=True, exist_ok=True)


def _generate_doc(idea: str, doc_spec: dict, stack: str):
    """Use Claude to generate a single document."""
    stack_note = f"\nTech stack: {stack}" if stack else ""

    prompt = (
        f"You are a senior software architect helping plan a new project.\n\n"
        f"Project idea:\n{idea}\n"
        f"{stack_note}\n\n"
        f"Task:\n{doc_spec['instruction']}\n\n"
        f"Output ONLY the document content in Markdown. No preamble, no explanation — "
        f"just the document itself, starting with a # heading."
    )

    # Also feed previously generated docs as context.
    context_parts = []
    for prev in _DOCS_TO_GENERATE:
        prev_path = ROOT / prev["path"]
        if prev_path.exists() and prev["path"] != doc_spec["path"]:
            content = read_file(prev_path)
            if len(content) > 100:
                context_parts.append(f"--- {prev['path']} ---\n{content}")

    if context_parts:
        prompt += "\n\nAlready-generated docs for reference:\n" + "\n\n".join(context_parts)

    code, output = run_capture(
        [CLAUDE_CMD, "-p", prompt, "--output-format", "text"],
        ROOT,
        timeout=300,
    )

    if code != 0:
        print(f"  WARNING: Claude exited with code {code}")
        if not output.strip():
            return

    write_file(ROOT / doc_spec["path"], output.strip() + "\n")


def _generate_phases(idea: str, num_phases: int, stack: str):
    """Use Claude to generate phase breakdown, prompts, and config."""
    stack_note = f"\nTech stack: {stack}" if stack else ""

    # Gather all generated docs as context.
    context = ""
    for doc_spec in _DOCS_TO_GENERATE:
        doc_path = ROOT / doc_spec["path"]
        if doc_path.exists():
            content = read_file(doc_path)
            context += f"\n--- {doc_spec['path']} ---\n{content}\n"

    prompt = (
        f"You are a senior software architect breaking a project into implementation phases.\n\n"
        f"Project idea:\n{idea}\n"
        f"{stack_note}\n\n"
        f"Project documentation:\n{context}\n\n"
        f"Task:\n"
        f"Break this project into exactly {num_phases} sequential implementation phases.\n"
        f"Each phase should be independently deployable and testable.\n\n"
        f"For EACH phase, output the following (in order, clearly separated):\n\n"
        f"=== PHASE <N>: <name> ===\n\n"
        f"--- GEMINI_PROMPT ---\n"
        f"Write the full Gemini UX agent prompt for this phase.\n"
        f"It should instruct Gemini to design the UX for this phase only.\n"
        f"Include: scope, requirements, screen list, user flows, states, components.\n"
        f"Assume previous phases are done.\n\n"
        f"--- CODEX_PROMPT ---\n"
        f"Write the full Codex implementation prompt for this phase.\n"
        f"It should instruct Codex to implement ALL backend + frontend code.\n"
        f"Include: specific files to create/modify, schemas, API routes, components, tests.\n"
        f"Reference the architecture and database docs.\n\n"
        f"--- PHASE_CONFIG ---\n"
        f"Output a JSON object for this phase:\n"
        f'{{"id": N, "name": "<phase name>", "enabled": true, "max_review_loops": 3}}\n\n'
        f"Be thorough and specific in the prompts. Each prompt should be self-contained "
        f"and give the agent everything it needs to execute without ambiguity."
    )

    code, output = run_capture(
        [CLAUDE_CMD, "-p", prompt, "--output-format", "text"],
        ROOT,
        timeout=600,
    )

    if code != 0:
        print(f"WARNING: Claude exited with code {code}")
        if not output.strip():
            return

    # Parse the output into individual phase files.
    _parse_and_write_phases(output, num_phases)


def _parse_and_write_phases(raw_output: str, num_phases: int):
    """Parse Claude's phase output and write individual prompt files + config."""
    import re

    phases_config = []

    for phase_num in range(1, num_phases + 1):
        # Extract Gemini prompt.
        gemini_prompt = _extract_section(raw_output, phase_num, "GEMINI_PROMPT")
        codex_prompt = _extract_section(raw_output, phase_num, "CODEX_PROMPT")
        phase_config = _extract_section(raw_output, phase_num, "PHASE_CONFIG")

        # Determine phase name from config or fallback.
        phase_name = f"Phase {phase_num}"
        if phase_config:
            try:
                cfg = json.loads(phase_config.strip())
                phase_name = cfg.get("name", phase_name)
            except json.JSONDecodeError:
                pass

        safe_name = phase_name.lower().replace(" ", "_").replace("-", "_")
        pad = str(phase_num).zfill(2)

        gemini_path = f"docs/prompts/gemini/{pad}_phase_{phase_num}_{safe_name}_ux.md"
        codex_path = f"docs/prompts/codex/{pad}_phase_{phase_num}_{safe_name}.md"
        ux_output = f"docs/03-ux/PHASE_{phase_num}_{safe_name.upper()}.md"
        review_output = f"docs/04-reviews/REVIEW_PHASE_{phase_num}_{safe_name.upper()}.md"

        # Write prompt files.
        if gemini_prompt:
            write_file(ROOT / gemini_path, gemini_prompt.strip() + "\n")
            print(f"  Wrote {gemini_path}")
        else:
            write_file(ROOT / gemini_path, f"# Gemini Prompt — Phase {phase_num}: {phase_name}\n\n(Generation failed — please write manually)\n")
            print(f"  WARNING: Could not extract Gemini prompt for phase {phase_num}")

        if codex_prompt:
            write_file(ROOT / codex_path, codex_prompt.strip() + "\n")
            print(f"  Wrote {codex_path}")
        else:
            write_file(ROOT / codex_path, f"# Codex Prompt — Phase {phase_num}: {phase_name}\n\n(Generation failed — please write manually)\n")
            print(f"  WARNING: Could not extract Codex prompt for phase {phase_num}")

        phases_config.append({
            "id": phase_num,
            "name": phase_name,
            "enabled": True,
            "max_review_loops": 3,
            "gemini_prompt": gemini_path,
            "ux_output": ux_output,
            "codex_prompt": codex_path,
            "claude_review_output": review_output,
            "context_files": [
                "docs/01-product/PRD.md",
                "docs/01-product/UX_FLOW.md",
                "docs/02-engineering/ARCHITECTURE.md",
                "docs/02-engineering/SYSTEM_DESIGN.md",
                "docs/02-engineering/DATABASE_SCHEMA.md",
                "docs/02-engineering/API_SPEC.md",
            ],
        })

    # Write phases.json.
    config_path = ROOT / "config" / "phases.json"
    write_file(config_path, json.dumps({"phases": phases_config}, indent=2) + "\n")
    print(f"  Wrote config/phases.json ({len(phases_config)} phases)")


def _extract_section(text: str, phase_num: int, section_name: str) -> str:
    """Extract a named section from a phase block.

    Looks for patterns like:
        --- GEMINI_PROMPT ---
        <content>
        --- CODEX_PROMPT ---
    """
    import re

    # Find the phase block boundary.
    phase_pattern = rf"===\s*PHASE\s*{phase_num}\b.*?==="
    phase_match = re.search(phase_pattern, text, re.IGNORECASE)
    if not phase_match:
        return ""

    # Find the next phase block (or end of text).
    next_phase = rf"===\s*PHASE\s*{phase_num + 1}\b"
    next_match = re.search(next_phase, text[phase_match.start():], re.IGNORECASE)
    if next_match:
        phase_block = text[phase_match.start():phase_match.start() + next_match.start()]
    else:
        phase_block = text[phase_match.start():]

    # Find the section within the phase block.
    section_start = rf"---\s*{section_name}\s*---"
    start_match = re.search(section_start, phase_block, re.IGNORECASE)
    if not start_match:
        return ""

    content_start = start_match.end()

    # Find the next section delimiter or end of block.
    next_section = re.search(r"---\s*\w+\s*---", phase_block[content_start:])
    if next_section:
        return phase_block[content_start:content_start + next_section.start()].strip()
    else:
        return phase_block[content_start:].strip()


if __name__ == "__main__":
    main()
