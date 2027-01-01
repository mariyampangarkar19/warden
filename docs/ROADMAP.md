# Warden: roadmap

## Stage 1: foundation (done)

- [x] FastAPI gateway: start run, model call, tool call, tool result, end run
- [x] Policy engine: one YAML per agent, allow / approve / block, deny by default, step limit, version hash
- [x] PII masking: Emirates ID, +971 phones, UAE IBAN, email; stable tokens; vault table
- [x] Injection screen (pattern based) on tool output
- [x] Approval queue with approve / reject and a note
- [x] Hash-chained audit log with verify (tamper test included)
- [x] Every step recorded with masked input and output (the data replay needs)
- [x] Dashboard in plain language: home (what needs you, where Warden stepped in), activity, run timeline, approvals, audit trail with verify and export, rules
- [x] Offline mode: dashboard still loads (empty, with the agent rules) when the API is offline
- [x] CI: ruff, pytest (24 tests), dashboard build; GitHub Pages deploy for the demo

## Stage 2: real guardrails

- [ ] First: an MCP proxy in front of the agent's tools, so agents need no code change and never hold tool credentials (see Pipelock, agentgateway)
- [ ] Approval alerts (Slack or email) and a timeout that rejects by default
- [x] Shared keys: `WARDEN_AGENT_KEY` for `/v1`, `WARDEN_REVIEWER_KEY` for approve/reject
- [ ] One key per agent, and a signed-in reviewer so the approver name comes from the login, not a text field
- [x] Let the agent check an approval's result (`GET /v1/approvals/{id}`) so a held action can resume
- [ ] Close the bypass: keep tool credentials inside Warden (tool registry) so an agent can't skip the gateway and call the tool directly
- [ ] Database migrations (Alembic) so schema changes don't mean deleting `warden.db`
- [ ] Wrap the inbox triage agent from backoffice-agents: point its model and tool calls at `/v1`
- [ ] Pass Claude `tools` through `llm/client.py` and run each `tool_use` block through the policy check
- [ ] Presidio for PERSON and free text; keep the UAE recognizers as Presidio PatternRecognizers
- [ ] Passport numbers and card numbers (with Luhn check)
- [ ] Encrypt `pii_vault.original` at rest; log every unmask
- [ ] Unmask arguments only when an approved tool actually runs
- [ ] Approval by amount (e.g. payments over AED 5,000)
- [ ] Stronger injection screen: classifier or LLM judge behind the same `screen()` function

## Stage 3: replay and evals

- [ ] `recorder/replay.py`: deterministic replay from recorded steps
- [ ] Re-run a recorded run under a changed policy or model; diff the two runs
- [ ] Dashboard: "Replay under…" button and side-by-side diff on the run page
- [ ] Red-team cases grouped by OWASP category (LLM01, LLM02, LLM06), run in CI
- [ ] Prove the gate: a deliberately weakened guardrail makes CI fail

## Stage 4: ship

- [ ] Demo GIF: agent emails a customer with an Emirates ID; Warden masks it, holds it, audit entry appears
- [ ] OpenTelemetry traces (GenAI conventions)
- [ ] Docker Compose (API + Postgres + dashboard) if reviewers want one command
- [ ] Portfolio card and dev.to post

Stretch: wrap QueryPilot (`policies/querypilot.yaml` is ready: block destructive SQL, mask PII columns), Arabic name detection, let ModelBench reuse recorded runs.
