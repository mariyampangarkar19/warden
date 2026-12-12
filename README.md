# Warden

A governance and reliability layer for AI agents. Warden sits between an agent and everything it touches: the model, its tools and the data that flows through them. It masks personal data before anything leaves the system, blocks tool calls an agent isn't allowed to make, asks a human before risky actions, keeps a tamper-evident audit trail, and records every run so it can be replayed and tested.

Built with UAE regulated industries in mind: it recognises Emirates ID numbers, +971 phone numbers and UAE IBANs, and its controls are mapped to the Central Bank of the UAE's responsible-AI guidance and the OWASP Top 10 for LLM applications.

> **Status:** in design (Dec 2026). This README is the build plan; sections fill in as features ship. All demo data is synthetic.

## How one agent step flows through Warden

1. The agent sends a model request or a tool call to Warden instead of calling it directly.
2. **PII masking** replaces personal data with tokens: names, emails, +971 phone numbers, Emirates ID numbers (784-...), UAE IBANs (AE...), passport numbers.
3. **Policy check** decides allow, block or ask a human. Each agent has a tool allowlist, and risky actions (sending an email, writing to a database, anything over a set amount) need approval.
4. **Injection screen** checks text coming back from tools and documents for hidden instructions before the agent sees it.
5. **Approval queue** holds risky actions until a person approves or rejects them in the dashboard.
6. **Audit log** writes every step, with its policy decision and approver, as an append-only entry chained to the one before by a hash, so any edit to history is detectable.
7. **Recorder** saves the whole run, so it can be replayed later against a new policy, prompt or model and the two runs compared.

```mermaid
flowchart LR
    AG[Agent] --> GW[Warden gateway]
    GW --> PII[PII masking<br/>Presidio + UAE recognizers]
    PII --> POL{Policy check<br/>allowlist, risk rules}
    POL -->|allow| CALL[Model or tool call]
    POL -->|ask| APQ[Approval queue] -->|approved| CALL
    POL -->|block| DENY[Blocked, reason returned]
    CALL --> INJ[Injection screen] --> AG
    GW --> LOG[(Hash-chained audit log)]
    GW --> REC[(Run recorder)] --> RP[Replay and evals in CI]
```

## Controls

| Warden part | CBUAE guidance theme | OWASP Top 10 for LLM apps (2025) |
|---|---|---|
| PII masking | Consumer protection, data accuracy | LLM02 Sensitive information disclosure |
| Policy check and tool allowlist | Governance proportionate to risk | LLM06 Excessive agency |
| Approval queue | Human in the loop and on the loop | LLM06 Excessive agency |
| Injection screen | Security and stress testing | LLM01 Prompt injection |
| Audit log | Documentation, internal audit | Supports every item |
| Record, replay and evals | Periodic stress testing, model inventory | Supports every item |

The full mapping lives in [docs/CONTROLS.md](docs/CONTROLS.md).

## Roadmap

- [ ] Gateway in front of the model, every call recorded, hash-chained audit log with a verify command
- [ ] PII masking with UAE recognizers, per-agent tool allowlist, approval gate, injection screen
- [ ] Replay a recorded run under a changed policy or model and show the difference
- [ ] Red-team cases grouped by OWASP category; CI fails if a guardrail regresses
- [ ] Dashboard: runs, step trace, approval queue, audit export
- [ ] Demo: an agent tries to email a customer with an Emirates ID in the text; Warden masks it, holds the email for approval, and the audit entry appears

## Stack

Python · FastAPI · Pydantic · Claude API (tool use) · Microsoft Presidio · Postgres · OpenTelemetry · pytest · GitHub Actions · React + TypeScript (Vite) · Docker Compose

Architecture and data plan: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

---
Mariyam Pangarkar · [LinkedIn](https://linkedin.com/in/mariyam-pangarkar) · [Portfolio](https://mariyampangarkar19.github.io)
