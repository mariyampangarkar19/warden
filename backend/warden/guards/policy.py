"""Policy engine: one YAML file per agent decides allow / approve / block."""

import fnmatch
import hashlib
from dataclasses import dataclass, field
from pathlib import Path
from typing import Literal

import yaml

Decision = Literal["allow", "approve", "block"]


@dataclass
class Policy:
    agent: str
    allow: list[str] = field(default_factory=list)
    approve: list[str] = field(default_factory=list)
    block: list[str] = field(default_factory=lambda: ["*"])
    max_steps: int = 20
    mask: list[str] = field(default_factory=list)
    version: str = "unversioned"
    raw: str = ""

    def decide(self, tool: str, step_count: int = 0) -> tuple[Decision, str]:
        if step_count >= self.max_steps:
            return "block", f"step limit reached ({self.max_steps})"
        # Explicit block beats everything except an exact allow/approve entry,
        # and the default `block: ["*"]` catches anything not listed.
        if _match(tool, self.approve):
            return "approve", f"'{tool}' needs human approval under policy {self.agent}"
        if _match(tool, self.allow):
            return "allow", f"'{tool}' is on the allowlist"
        if _match(tool, self.block):
            return "block", f"'{tool}' is not on the allowlist for {self.agent}"
        return "block", "no rule matched (deny by default)"


def _match(tool: str, patterns: list[str]) -> bool:
    # fnmatchcase, not fnmatch: fnmatch ignores case on Windows, so "SEND_EMAIL"
    # would match an allow rule for "send_email" there and nowhere else.
    return any(fnmatch.fnmatchcase(tool, p) for p in patterns)


def parse_policy(text: str) -> Policy:
    data = yaml.safe_load(text) or {}
    tools = data.get("tools", {})
    return Policy(
        agent=data["agent"],
        allow=tools.get("allow", []),
        approve=tools.get("approve", []),
        block=tools.get("block", ["*"]),
        max_steps=data.get("limits", {}).get("max_steps", 20),
        mask=data.get("pii", {}).get("mask", []),
        version=hashlib.sha256(text.encode()).hexdigest()[:10],
        raw=text,
    )


def load_policies(directory: Path) -> dict[str, Policy]:
    policies: dict[str, Policy] = {}
    for path in sorted(directory.glob("*.y*ml")):
        p = parse_policy(path.read_text())
        policies[p.agent] = p
    return policies
