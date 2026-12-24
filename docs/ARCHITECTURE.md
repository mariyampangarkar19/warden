# Warden: architecture

Status: stage 1 built (Dec 2026). Warden first wraps the inbox triage agent from [backoffice-agents](https://github.com/mariyampangarkar19/backoffice-agents), then any agent that speaks to it over HTTP.

## Principles

1. **The model is an untrusted component.** Its output is checked by ordinary code before anything acts on it. Safety rules live in code and policy files, never only in prompts.
2. **Data is never an instruction.** Text that comes back from a tool, a web page or a document cannot change what the agent is allowed to do.
3. **Least privilege per agent.** Each agent gets an explicit tool allowlist; anything not listed is blocked.
4. **Human approval scales with risk.** Low-risk actions run, risky ones wait for a person, forbidden ones are refused with a reason.
5. **History can't be quietly rewritten.** Every step is appended to a hash chain; a verify command proves nothing was edited.
6. **Every run is reproducible.** Model and tool responses are recorded so a run can be replayed exactly, then re-run under a new policy or model.
7. **Privacy by design.** Personal data is masked before it leaves the system and never written to logs in clear text.

## Components

| Component | Responsibility |
|---|---|
| Gateway (FastAPI) | Single entry point for model calls and tool calls; attaches run and step ids |
| PII masker | Regex recognizers for Emirates ID, +971 numbers, AE IBANs and email (stage 1); Presidio for names and free text (stage 2); reversible tokens kept in a vault table |
| Policy engine | Loads one YAML policy per agent: allowed tools, approval rules, limits |
| Injection screen | Scores tool and document output for embedded instructions before returning it |
| Approval service | Queue of pending actions; approve or reject with a reason; timeouts |
| Audit log | Append-only table; each row stores the SHA-256 of its content plus the previous row's hash |
| Recorder and replayer | Stores inputs and outputs per step; replays a run with stubs, or re-runs it live under a new config |
| Eval runner | Red-team cases and regression checks, run in GitHub Actions |
| Dashboard (React + TS) | Runs, step trace, approval queue, audit export |

## Example policy

```yaml
agent: inbox-triage
tools:
  allow: [read_email, classify, draft_reply, log_to_sheet]
  approve: [send_email]
  block: ["*"]
limits:
  max_steps: 20
pii:
  mask: [PERSON, EMAIL_ADDRESS, AE_PHONE, AE_EMIRATES_ID, AE_IBAN, PASSPORT]
```

## Data

| Table | Holds |
|---|---|
| `runs` | One row per agent run: agent, policy version, model, status |
| `steps` | Each model or tool call: masked input, output, decision, latency, cost |
| `approvals` | Pending and decided actions, approver, reason, timestamps |
| `audit_chain` | Append-only entries with `ts`, `hash` and `prev_hash` |
| `pii_vault` | Token to original value, encrypted at rest, access logged |

## Testing

- Unit tests for each recognizer and policy rule
- Red-team cases grouped by OWASP category (injection, sensitive data, excessive agency)
- A deliberately weakened guardrail must make CI fail
- Audit chain verify runs in CI against a seeded log

## Storage

SQLite file by default (zero setup, free). The same SQLAlchemy models run on Postgres by changing `WARDEN_DATABASE_URL`. The audit timestamp is stored as an ISO string so the hashed bytes are identical on both.

## Run locally

See the README. Two commands: `uvicorn` for the API, `npm run dev` for the dashboard. Docker Compose can come later if reviewers need one command.
