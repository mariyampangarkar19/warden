# Warden: control mapping

How each part of Warden lines up with the Central Bank of the UAE's responsible-AI guidance for licensed financial institutions (February 2026) and the OWASP Top 10 for LLM applications (2025). This is a design mapping for a portfolio project, not a compliance certification.

| Warden part | What it does | CBUAE guidance theme | OWASP LLM Top 10 |
|---|---|---|---|
| PII masking | Replaces personal data with tokens before it reaches a model or tool | Consumer protection, data accuracy | LLM02 Sensitive information disclosure |
| Policy check and tool allowlist | Allows, blocks or escalates each tool call per agent | Governance proportionate to risk | LLM06 Excessive agency |
| Approval queue | A person approves risky actions before they happen | Human in the loop and on the loop | LLM06 Excessive agency |
| Injection screen | Strips or flags instructions hidden in tool and document output | Security and stress testing | LLM01 Prompt injection |
| Audit log | Hash-chained record of every step, decision and approver | Documentation, internal audit | Supports every item |
| Record, replay and evals | Reproduces runs and tests changes before release | Periodic stress testing, model inventory | Supports every item |
