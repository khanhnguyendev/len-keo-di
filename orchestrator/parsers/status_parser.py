"""Extract structured status blocks from agent output.

Agents are instructed to include a JSON status block in their output:

```json
{
  "phase": 2,
  "agent": "claude",
  "status": "changes_required",
  "output_file": "docs/04-reviews/...",
  "requires_patch": true,
  "blockers": [],
  "next_action": "run codex patch"
}
```

If the block is missing, we fall back to heuristic keyword matching.
"""

from __future__ import annotations

import json
import re
from typing import Optional

from orchestrator.models import ReviewDecision


def extract_status_block(text: str) -> Optional[dict]:
    """Try to find a JSON status block fenced in ```json ... ```."""
    # Look for fenced JSON blocks.
    pattern = r"```json\s*\n(\{[^`]*?\})\s*\n```"
    matches = re.findall(pattern, text, re.DOTALL)

    for match in matches:
        try:
            obj = json.loads(match)
            # Must have at least a "status" key to be considered a status block.
            if "status" in obj:
                return obj
        except json.JSONDecodeError:
            continue

    # Also try an unfenced JSON object that looks like a status block.
    pattern2 = r'\{\s*"phase"\s*:.*?"status"\s*:.*?\}'
    matches2 = re.findall(pattern2, text, re.DOTALL)
    for match in matches2:
        try:
            obj = json.loads(match)
            if "status" in obj:
                return obj
        except json.JSONDecodeError:
            continue

    return None


def parse_review_decision(text: str, status_block: Optional[dict] = None) -> ReviewDecision:
    """Determine the review decision from Claude's output.

    Prefers the structured status block. Falls back to heuristic keyword matching.
    """
    if status_block and "status" in status_block:
        raw = status_block["status"].lower().strip()
        mapping = {
            "approved": ReviewDecision.APPROVED,
            "approve": ReviewDecision.APPROVED,
            "changes_required": ReviewDecision.CHANGES_REQUIRED,
            "changes required": ReviewDecision.CHANGES_REQUIRED,
            "no_action_needed": ReviewDecision.NO_ACTION_NEEDED,
            "no action needed": ReviewDecision.NO_ACTION_NEEDED,
            "blocked": ReviewDecision.BLOCKED,
        }
        if raw in mapping:
            return mapping[raw]

    # Heuristic: scan text for keywords.
    lower = text.lower()

    # Check for blocking signals first.
    if "blocked" in lower and "blocker" in lower:
        return ReviewDecision.BLOCKED

    has_approve = bool(re.search(r"\bapprove\b", lower))
    has_required_fixes = bool(
        re.search(r"required fix", lower)
        or "changes required" in lower
        or "changes_required" in lower
    )

    # "APPROVE with required fixes" means changes are needed.
    if has_approve and has_required_fixes:
        return ReviewDecision.CHANGES_REQUIRED

    # Clean approve with no caveats.
    if has_approve:
        return ReviewDecision.APPROVED

    if has_required_fixes:
        return ReviewDecision.CHANGES_REQUIRED

    if "no action needed" in lower or "no fixes" in lower:
        return ReviewDecision.NO_ACTION_NEEDED

    return ReviewDecision.UNKNOWN


def parse_requires_patch(status_block: Optional[dict], decision: ReviewDecision) -> bool:
    """Determine if a codex patch is needed."""
    if status_block and "requires_patch" in status_block:
        return bool(status_block["requires_patch"])
    return decision == ReviewDecision.CHANGES_REQUIRED


def parse_blockers(status_block: Optional[dict]) -> list[str]:
    if status_block and "blockers" in status_block:
        return list(status_block["blockers"])
    return []
