"""Record and replay. Stage 3 on the roadmap (yours to build).

Every step is already recorded in the `steps` table with its masked input and
output, so the data for replay exists from day one. What's left:

1. replay(run_id): re-feed each recorded step's input, but answer model and tool
   calls from the recording instead of calling them (deterministic).
2. rerun(run_id, policy=..., model=...): same inputs, live calls under a new
   policy or model, saved as a new run.
3. diff(run_a, run_b): per step, compare decision, output and PII found.
   Show it on the dashboard's run page.
"""

from sqlalchemy.orm import Session


def replay(session: Session, run_id: str) -> str:
    raise NotImplementedError("Stage 3: see module docstring")


def diff(session: Session, run_a: str, run_b: str) -> list[dict]:
    raise NotImplementedError("Stage 3: see module docstring")
