# Warden: stack decisions

Goal for the stack: cheapest and fastest to build and run, while still looking like what a bank's AI platform team would use.

| Decision | Choice | Why | Revisit when |
|---|---|---|---|
| API | FastAPI + Pydantic | Typed request/response, automatic `/docs` page, same stack as the other agents | Never, it fits |
| Database | SQLite via SQLAlchemy | Free, no server, one file; switch to Postgres with one env var | Hosting it for others (Neon free tier) |
| Model | Stub by default, Claude API optional | Tests and demos cost nothing; real calls only when you choose | Recording the demo GIF |
| Default model | Claude Haiku | Cheapest Claude model, fast, enough for triage-style agents | An agent needs harder reasoning |
| PII | Own regex recognizers first | No 500 MB spaCy download, runs in CI in under a second; UAE patterns are your own work | Stage 2: add Presidio for names |
| Policies | YAML per agent | A risk or compliance reviewer can read and edit them without code | Need per-user or per-amount rules |
| Injection screen | Pattern list | Transparent, testable, easy to grow with red-team cases | Stage 2: add a classifier or LLM judge |
| Audit | SHA-256 hash chain in a normal table | Tamper-evident without extra infrastructure | Need signed checkpoints or external anchoring |
| Dashboard | React + TypeScript + Vite, plain CSS | Fast builds, no UI library to learn or pay for; tokens at the top of `styles.css` | A component library would genuinely save time |
| Routing | HashRouter | Works on GitHub Pages without server rewrites | Moving to a real host |
| Data fetching | Small `useApi` hook | No extra dependency | Caching, polling or mutations get complex: TanStack Query |
| Hosting | Dashboard on GitHub Pages in demo mode (free) | Shareable link for recruiters with zero running cost | You want a live backend online (Render or Fly free tier) |
| Package managers | uv (Python), npm | uv is the fastest Python installer; npm needs no extra setup | — |
| CI | GitHub Actions: ruff, pytest, dashboard build | Free for public repos; tests double as the guardrail regression gate | — |
