"""Pydantic schemas for evidence-bound CI/deployment investigation verdicts.

Preserved from the initial prototype for use in Milestone 5 (AI Investigator).
"""

from typing import Literal
from pydantic import BaseModel, Field


class Citation(BaseModel):
    """A single piece of concrete evidence observed in logs, diffs, or run history."""

    source_type: Literal["log", "diff", "history", "file"] = Field(
        description="Where this evidence came from."
    )
    reference: str = Field(
        description="Exact pointer, e.g. 'job:test L142' or 'src/app.py:18' or 'run #9812'."
    )
    excerpt: str = Field(
        description="Verbatim snippet copied from the source (1-3 lines max)."
    )


class Verdict(BaseModel):
    """Structured final output of the PostRun evidence-bound investigator."""

    category: Literal[
        "code_regression",
        "flaky_test",
        "infra_flake",
        "config_or_env",
        "inconclusive",
    ] = Field(
        description=(
            "Root-cause classification. Use 'inconclusive' if you cannot back "
            "the diagnosis with verbatim citations from the fetched logs."
        )
    )
    summary: str = Field(
        description="One-sentence plain-English headline of what happened."
    )
    root_cause: str = Field(
        description="Concise technical explanation referencing the exact evidence."
    )
    citations: list[Citation] = Field(
        default_factory=list,
        description="Required when category != 'inconclusive'. Verbatim receipts.",
    )
    confidence: float = Field(
        ge=0.0,
        le=1.0,
        description="Confidence score between 0.0 and 1.0.",
    )
    next_action: str = Field(
        description="Concrete next step for the developer (e.g. file to fix or re-run)."
    )
