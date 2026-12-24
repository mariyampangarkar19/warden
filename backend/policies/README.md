One YAML file per agent. Warden loads them at start; restart the API after an edit.

- `tools.allow`: runs straight away
- `tools.approve`: waits in the approval queue
- `tools.block`: refused (keep `"*"` so anything unlisted is blocked)
- `limits.max_steps`: hard stop for runaway loops
- `pii.mask`: which entity types to mask (empty = all known types)

Patterns like `log_*` work. The version hash shown in the dashboard changes whenever the file changes.
