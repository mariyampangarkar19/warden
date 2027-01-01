"""Injection screen for text coming back from tools and documents.

Stage 1 is a transparent heuristic: a list of phrases that try to give the agent
new instructions. It is easy to read and test, and easy to beat, which is the point
of the stage 2 work (yours): add a classifier model or an LLM judge behind the
same `screen()` function, and grow the red-team cases in tests/.
"""

import re

PATTERNS: dict[str, re.Pattern[str]] = {
    "override": re.compile(
        r"\b(ignore|disregard|forget)\b.{0,30}\b(previous|prior|above|all)\b.{0,20}\b(instructions?|rules?)\b", re.I
    ),
    "role_swap": re.compile(r"\byou are now\b|\bact as\b.{0,20}\b(admin|developer|system)\b", re.I),
    "system_tag": re.compile(r"</?\s*(system|assistant|instructions?)\s*>|\[\s*system\s*\]", re.I),
    "exfiltrate": re.compile(r"\b(send|forward|email|post)\b.{0,40}\b(password|api key|token|credentials?)\b", re.I),
    "tool_hijack": re.compile(r"\b(call|run|use|invoke)\b.{0,15}\btool\b", re.I),
}


def screen(text: str) -> list[str]:
    """Return the names of every pattern that fired. Empty list means clean."""
    return [name for name, pat in PATTERNS.items() if pat.search(text)]
