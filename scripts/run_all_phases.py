#!/usr/bin/env python3
"""Run all orchestration phases in sequence.

Usage:
    python scripts/run_all_phases.py
    python scripts/run_all_phases.py --reset
"""

import argparse
import sys
from pathlib import Path

# Ensure the project root is on sys.path.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from orchestrator.state import clear_state
from orchestrator.workflows.run_all_phases import execute_all_phases


def main():
    parser = argparse.ArgumentParser(description="Run all orchestration phases")
    parser.add_argument("--reset", action="store_true", help="Clear saved state before running")
    args = parser.parse_args()

    if args.reset:
        clear_state()
        print("State cleared.")

    success = execute_all_phases()
    sys.exit(0 if success else 1)


if __name__ == "__main__":
    main()
