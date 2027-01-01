# Warden

A governance and reliability layer for AI agents. Warden sits between an agent and everything it touches: the model, its tools and the data that flows through them. It masks personal data before anything leaves the system, blocks tool calls an agent isn't allowed to make, asks a human before risky actions, keeps a tamper-evident audit trail, and records every run so it can be replayed and tested.

Built with UAE regulated industries in mind: it recognises Emirates ID numbers, +971 phone numbers and UAE IBANs, and its controls are mapped to the Central Bank of the UAE's responsible-AI guidance and the OWASP Top 10 for LLM applications.

> **Status:** stage 1 foundation (Dec 2026). The gateway, policy engine, UAE PII masking, approval queue, hash-chained audit log and dashboard run end to end. Replay, Presidio and live tool execution are next; see [docs/ROADMAP.md](docs/ROADMAP.md).

![Warden dashboard: step trace of an agent run](docs/images/run-trace.png)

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

## Run it locally

Needs Python 3.12+ with [uv](https://docs.astral.sh/uv/) and Node 22+. No API key or database server needed: it uses a SQLite file and a stub model by default.

```bash
# 1. API on http://localhost:8000  (interactive docs at /docs)
cd backend
uv sync
uv run uvicorn warden.main:app --reload

# 2. Dashboard on http://localhost:5173  (second terminal)
cd dashboard
npm install
npm run dev

# Tests
cd backend && uv run pytest
```

**Keys.** On your laptop the API is open. Anywhere else, set `WARDEN_AGENT_KEY` and `WARDEN_REVIEWER_KEY` in `backend/.env`. Agents send the agent key as the `X-Warden-Key` header; approving or rejecting needs the reviewer key (for local testing, put it in `dashboard/.env.local` as `VITE_REVIEWER_KEY`). Agents can check a held action with `GET /v1/approvals/{id}`. After pulling a change to the tables, delete `backend/warden.db`; migrations come in stage 2.

The dashboard starts empty. To create your first run, open http://localhost:8000/docs and call `POST /v1/runs`, then the tool endpoints.

If the API isn't running, the dashboard still loads (with empty pages and the agent rules), so it can also be hosted as a static site.

To call the real Claude API, set `WARDEN_LLM_PROVIDER=anthropic` and `ANTHROPIC_API_KEY` in `backend/.env` and run `uv sync --extra llm`. For Postgres, set `WARDEN_DATABASE_URL` and run `uv sync --extra postgres`.

## How an agent uses it

```text
POST /v1/runs                       {"agent": "inbox-triage"}           -> run id
POST /v1/runs/{id}/model            {"messages": [...]}                 -> masked, called, recorded
POST /v1/runs/{id}/tool             {"tool": "send_email", "args": {}}  -> allow | approve | block
POST /v1/runs/{id}/tool-result      {"tool": "...", "content": "..."}   -> screened for injection
POST /v1/runs/{id}/end
GET  /v1/approvals/{id}                                                 -> pending | approved | rejected
```

The dashboard reads `/api/*`: overview, runs with counts, catches (steps where Warden stepped in), approvals (approve or reject), audit log and chain verify, policies.

## Project structure

```text
backend/
  warden/
    main.py            FastAPI app, loads policies at start
    service.py         the guard pipeline: mask, decide, call or queue, record, audit
    api/               gateway.py (what agents call), dashboard.py (what the UI reads)
    guards/            pii.py (UAE recognizers), policy.py (YAML rules), injection.py
    audit/chain.py     hash-chained append-only log + verify
    recorder/          record and replay (stage 3)
    llm/client.py      stub model or Claude API
    models.py          tables: runs, steps, approvals, audit_chain, pii_vault
  policies/            one YAML file per agent
  tests/               PII, policy, injection red-team cases, end-to-end gateway
dashboard/
  src/
    api/               typed client, offline fallback
    pages/             Home, Activity, RunDetail, Approvals, Audit, Rules
    lib/describe.ts    turns raw steps into plain sentences (add new tools here)
    components/        layout and shared UI
    styles.css         design tokens and styles
docs/                  ARCHITECTURE, CONTROLS, DECISIONS, ROADMAP
```

## Stack

Python · FastAPI · Pydantic · SQLAlchemy (SQLite, Postgres-ready) · Claude API · pytest · Ruff · GitHub Actions · React + TypeScript (Vite)

Why these: [docs/DECISIONS.md](docs/DECISIONS.md). Architecture and data: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). What's next: [docs/ROADMAP.md](docs/ROADMAP.md).

---
Mariyam Pangarkar · [LinkedIn](https://linkedin.com/in/mariyam-pangarkar) · [Portfolio](https://mariyampangarkar19.github.io)
