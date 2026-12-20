# Tests
Run: `npm test` (Vitest, 17 tests, no keys needed)
- server/tests/engine.test.ts (8): baseline math, frontier never downgraded, downgrade, caching, batch, 20% committed, levers sum to total (no double-count), caching not credited on replaced model.
- server/tests/intake.test.ts (3): LLM output validation: valid + fenced JSON accepted, non-JSON rejected, unknown model / out-of-range share rejected.
- server/tests/local-intake.test.ts (3): built-in parser on the assignment example, inferred flags, empty input.
- server/tests/api.test.ts (3): keyless intake, report save + public JSON without private fields + OG/Twitter tags + PNG, lead storage + email outbox + bad email rejected.
