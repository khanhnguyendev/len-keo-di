"""Safe git operations for automated commits."""

from __future__ import annotations

from pathlib import Path
from typing import Optional

from orchestrator.utils.shell import run_capture


def has_changes(cwd: Path, files: list[str]) -> bool:
    """Check if any of the given files have uncommitted changes."""
    # Check both staged and unstaged changes for specific files.
    for f in files:
        code, output = run_capture(["git", "status", "--porcelain", f], cwd)
        if code == 0 and output.strip():
            return True
    return False


def has_any_changes(cwd: Path) -> bool:
    """Check if the working tree has any changes at all."""
    code, output = run_capture(["git", "status", "--porcelain"], cwd)
    return code == 0 and bool(output.strip())


def stage_files(cwd: Path, files: list[str]) -> bool:
    """Stage specific files. Returns True on success."""
    existing = [f for f in files if (cwd / f).exists()]
    if not existing:
        return False
    code, _ = run_capture(["git", "add", "--"] + existing, cwd)
    return code == 0


def commit(cwd: Path, message: str) -> Optional[str]:
    """Create a commit. Returns the commit hash or None on failure."""
    # Check if there's anything staged.
    code, output = run_capture(["git", "diff", "--cached", "--quiet"], cwd)
    if code == 0:
        # Nothing staged.
        return None

    code, output = run_capture(["git", "commit", "-m", message], cwd)
    if code != 0:
        return None

    code, hash_out = run_capture(["git", "rev-parse", "--short", "HEAD"], cwd)
    return hash_out.strip() if code == 0 else "unknown"


def safe_commit(
    cwd: Path,
    files: list[str],
    message: str,
) -> Optional[str]:
    """Stage specific files and commit if there are changes.

    Returns commit hash, or None if nothing to commit.
    """
    if not has_changes(cwd, files):
        return None

    if not stage_files(cwd, files):
        return None

    return commit(cwd, message)


def is_repo_clean(cwd: Path) -> bool:
    """Check that the repo has no uncommitted changes."""
    return not has_any_changes(cwd)
