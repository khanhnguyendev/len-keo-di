# Agents Automation

Multi-agent orchestrator that turns your idea into a working MVP.

**You brainstorm → Agents build.**

```
Your Idea
    ↓
[init_project.py] → Claude generates docs (PRD, Architecture, Schema, API)
    ↓
[run_phase.py] or [run_all_phases.py]
    ↓
┌─────────────────────────────────────────────────┐
│  Phase N                                        │
│                                                 │
│  1. Gemini  → UX Spec (screens, flows, states)  │
│  2. Codex   → Implementation (code, DB, API)    │
│  3. Claude  → Code Review (security, spec)      │
│       ↕                                         │
│  Codex Patch ← Review Feedback (up to 3 loops)  │
│       ↕                                         │
│  Claude Re-review → Approved? → Next Phase      │
│                                                 │
│  Auto-commit at each step                       │
└─────────────────────────────────────────────────┘
```

## Prerequisites

| Tool | Install |
|------|---------|
| Python 3.10+ | `brew install python` |
| [Gemini CLI](https://github.com/google-gemini/gemini-cli) | `npm install -g @anthropic-ai/gemini-cli` |
| [Codex CLI](https://github.com/openai/codex) | `npm install -g @openai/codex` |
| [Claude CLI](https://github.com/anthropics/claude-code) | `npm install -g @anthropic-ai/claude-code` |

## Quick Start

```bash
# 1. Setup
chmod +x setup.sh && ./setup.sh

# 2. Bootstrap from your idea
python3 scripts/init_project.py \
  --idea "A collaborative trip planner where groups vote on dates and destinations" \
  --phases 5 \
  --stack "Next.js + Supabase"

# 3. Review generated docs
ls docs/

# 4. Run all phases
python3 scripts/run_all_phases.py

# Or run one at a time
python3 scripts/run_phase.py --phase 1
```

## How It Works

### Step 1: `init_project.py` — Brainstorm → Docs

Takes your idea and generates:
- `docs/01-product/PRD.md` — Product Requirements
- `docs/01-product/UX_FLOW.md` — User Experience Flow
- `docs/02-engineering/ARCHITECTURE.md` — System Architecture
- `docs/02-engineering/SYSTEM_DESIGN.md` — Detailed Design
- `docs/02-engineering/DATABASE_SCHEMA.md` — Database Schema
- `docs/02-engineering/API_SPEC.md` — API Specification
- `docs/prompts/gemini/` — UX prompts per phase
- `docs/prompts/codex/` — Implementation prompts per phase
- `config/phases.json` — Phase configuration

### Step 2: `run_phase.py` — Execute One Phase

Each phase runs 3 agents in sequence:

1. **Gemini** (UX Agent) — Designs screens, flows, states
2. **Codex** (Implementation Agent) — Writes the actual code
3. **Claude** (Review Agent) — Reviews for correctness, security, spec alignment

If Claude requests changes, Codex patches and Claude re-reviews (up to 3 loops).

Each step auto-commits to git.

### Step 3: `run_all_phases.py` — Execute All Phases

Runs all enabled phases sequentially. Skips already-completed phases (resume support).

## Project Structure

```
.
├── config/
│   └── phases.json          # Phase definitions
├── docs/
│   ├── 01-product/          # PRD, UX Flow
│   ├── 02-engineering/      # Architecture, Schema, API
│   ├── 03-ux/               # Gemini output (generated)
│   ├── 04-reviews/          # Claude output (generated)
│   └── prompts/
│       ├── codex/           # Codex prompts per phase
│       └── gemini/          # Gemini prompts per phase
├── orchestrator/            # Core engine
│   ├── config.py            # Paths, CLI commands
│   ├── console.py           # Rich terminal output + spinner
│   ├── models.py            # Data models
│   ├── state.py             # Workflow state persistence
│   ├── git_ops.py           # Safe git commits
│   ├── runners/             # Agent runners
│   │   ├── gemini.py
│   │   ├── codex.py
│   │   └── claude.py
│   ├── parsers/
│   │   └── status_parser.py # Parse review decisions
│   ├── utils/
│   │   ├── shell.py         # Subprocess execution
│   │   ├── files.py         # File I/O
│   │   └── time.py          # Time formatting
│   └── workflows/
│       ├── run_phase.py     # Single phase workflow
│       └── run_all_phases.py
├── scripts/
│   ├── init_project.py      # Bootstrap from idea
│   ├── run_phase.py         # CLI: run one phase
│   └── run_all_phases.py    # CLI: run all phases
├── templates/               # Prompt templates
├── logs/                    # Execution logs
├── setup.sh                 # Setup script
└── pyproject.toml
```

## Configuration

### Environment Variables

```bash
# Override agent CLI commands
ORCHESTRATOR_GEMINI_CMD=gemini
ORCHESTRATOR_CODEX_CMD=codex
ORCHESTRATOR_CLAUDE_CMD=claude

# Project name (used in prompts)
PROJECT_NAME=my-app
```

### phases.json

```json
{
  "phases": [
    {
      "id": 1,
      "name": "Auth and Profile",
      "enabled": true,
      "max_review_loops": 3,
      "gemini_prompt": "docs/prompts/gemini/01_phase_1_auth_ux.md",
      "ux_output": "docs/03-ux/PHASE_1_AUTH.md",
      "codex_prompt": "docs/prompts/codex/01_phase_1_auth.md",
      "claude_review_output": "docs/04-reviews/REVIEW_PHASE_1_AUTH.md",
      "context_files": [
        "docs/01-product/PRD.md",
        "docs/02-engineering/ARCHITECTURE.md"
      ]
    }
  ]
}
```

## Resume Support

The orchestrator saves state to `.orchestrator-state.json`. If interrupted, re-run the same command to continue where it left off.

```bash
# Reset state to start fresh
python3 scripts/run_phase.py --phase 1 --reset
python3 scripts/run_all_phases.py --reset
```

## Logs

Full execution logs are saved to `logs/` with timestamps:
```
logs/phase-1-20260309-143201.log
logs/all-phases-20260309-150000.log
```
