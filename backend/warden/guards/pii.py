"""PII masking.

Stage 1 uses fast regex recognizers, so it runs anywhere with no model downloads.
Stage 2 (yours): plug in Microsoft Presidio for names and free-text entities,
keeping these UAE recognizers as custom Presidio PatternRecognizers.
"""

import hashlib
import hmac
import os
import re
import secrets
from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class Recognizer:
    entity: str
    pattern: re.Pattern[str]


# Order matters: more specific patterns first, so an IBAN isn't half-eaten by a phone rule.
RECOGNIZERS: list[Recognizer] = [
    # UAE IBAN: AE + 2 check digits + 3-digit bank code + 16-digit account (23 chars)
    Recognizer("AE_IBAN", re.compile(r"\bAE\d{2}(?:\s?\d{4}){4}\s?\d{3}\b", re.I)),
    # Emirates ID: 784-YYYY-NNNNNNN-N (dashes optional)
    Recognizer("AE_EMIRATES_ID", re.compile(r"\b784-?\d{4}-?\d{7}-?\d\b")),
    Recognizer("EMAIL_ADDRESS", re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.-]+\b")),
    # UAE phone: +971 / 00971 / 0, then mobile 5X or landline area code
    Recognizer(
        "AE_PHONE",
        re.compile(r"(?<!\w)(?:\+971|00971|0)[\s-]?(?:5\d|[2-9])[\s-]?\d{3}[\s-]?\d{4}\b"),
    ),
    # TODO(stage 2): passport numbers, credit cards (Luhn check), PERSON via Presidio
]


@dataclass
class MaskResult:
    text: str
    found: list[str] = field(default_factory=list)  # entity types, in order seen
    vault: dict[str, tuple[str, str]] = field(default_factory=dict)  # token -> (entity, original)


# Tokens are keyed with a secret. A plain hash of an Emirates ID or phone number can be
# reversed by trying every possible value, so the key must stay out of the logs and the
# database. Set WARDEN_TOKEN_SECRET to keep tokens stable across restarts; without it a
# random key is made at start-up, so tokens only match within one process.
_SECRET = (os.environ.get("WARDEN_TOKEN_SECRET") or secrets.token_hex(32)).encode()


def _token(entity: str, value: str) -> str:
    # Same value always gets the same token within a deployment, so the model can
    # still tell "the same customer" apart from "a different customer".
    digest = hmac.new(_SECRET, value.encode(), hashlib.sha256).hexdigest()[:16]
    return f"<{entity}_{digest}>"


def mask_text(text: str, entities: list[str] | None = None) -> MaskResult:
    """Mask `entities` (all known ones if None or empty)."""
    result = MaskResult(text=text)
    for rec in RECOGNIZERS:
        if entities and rec.entity not in entities:
            continue

        def _sub(m: re.Match[str], rec: Recognizer = rec) -> str:
            tok = _token(rec.entity, m.group(0))
            result.found.append(rec.entity)
            result.vault[tok] = (rec.entity, m.group(0))
            return tok

        result.text = rec.pattern.sub(_sub, result.text)
    return result


def mask_obj(obj: Any, entities: list[str] | None = None) -> tuple[Any, MaskResult]:
    """Mask every string inside a JSON-like object. Returns (masked_obj, combined result)."""
    combined = MaskResult(text="")

    def walk(o: Any) -> Any:
        if isinstance(o, str):
            r = mask_text(o, entities)
            combined.found.extend(r.found)
            combined.vault.update(r.vault)
            return r.text
        if isinstance(o, dict):
            return {k: walk(v) for k, v in o.items()}
        if isinstance(o, list):
            return [walk(v) for v in o]
        return o

    return walk(obj), combined


def unmask_text(text: str, vault: dict[str, str]) -> str:
    """Put originals back, e.g. just before an *approved* tool actually runs."""
    for tok, original in vault.items():
        text = text.replace(tok, original)
    return text
