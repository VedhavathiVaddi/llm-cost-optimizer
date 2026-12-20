# Prompts
Full system prompt: server/src/intake/prompt.ts. Output is parsed as JSON and validated by `LinesSchema` (server/src/engine/schema.ts); model ids are checked against the catalog.
Why: JSON-only, model-id whitelist, "inferred" field list for UI flagging, user text treated as data (prompt-injection guard).
TODO (yours, honest): what you tried that didn't work; inputs that broke early versions.
