#!/usr/bin/env python3
"""Run a single orchestration phase.

Usage:
    python scripts/run_phase.py --phase 2
    python scripts/run_phase.py --phase 3 --reset
"""

import argparse
import sys
from pathlib import Path

# Ensure the project root is on sys.path.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from orchestrator.state import clear_state
from orchestrator.workflows.run_phase import execute_phase


def main():
    parser = argparse.ArgumentParser(description="Run a single orchestration phase")
    parser.add_argument("--phase", type=int, required=True, help="Phase number (1-5)")
    parser.add_argument("--reset", action="store_true", help="Clear saved state before running")
    args = parser.parse_args()

    if args.reset:
        clear_state()
        print("State cleared.")

    success = execute_phase(args.phase)
    sys.exit(0 if success else 1)


if __name__ == "__main__":
    main()
