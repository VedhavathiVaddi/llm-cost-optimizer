# LLM Cost Optimizer

Free web app that shows how much a team could save on LLM API costs: describe a workload, get a cost breakdown (model downgrade, routing, caching, batch, committed capacity), a shareable report URL with a social preview image, and optional email capture. Built for engineers and founders watching their API bill.

**Runs with ZERO API keys.** Plain-English intake uses a built-in rule-based parser; an Anthropic key only upgrades it to an LLM. Reports and leads are stored in local JSON files; "emails" go to `server/data/outbox.log` unless you add a Resend key.

## Quick start
```
npm run setup      # installs server + web, builds the frontend
npm start          # http://localhost:8787 (API + app + /report/:id + /og/:id.png)
npm test           # 17 tests
```
Dev mode with hot reload: `cd server && npm run dev` and `cd web && npm run dev` (open :5173).
Env vars: all optional, see `server/.env.example`.

## Status
Done: workload form (persisted), intake (built-in parser + optional LLM, schema-validated, inferred values flagged), deterministic cost engine, results dashboard + lever chart, public report URLs, dynamic OG image + Twitter card, lead capture, rate limits, input caps, daily spend cap, CI.
Still yours to do: verify prices (PRICING_SOURCES.md), benchmark links (MODEL_TIERS.md), real customer interviews, BUILD_LOG/RETRO, GTM/UNIT_ECONOMICS/LANDING_COPY/METRICS, deploy, screenshots + demo video, Lighthouse check.
Known limits: file storage is single-instance (swap `server/src/store.ts` for Postgres/Supabase to scale or for serverless hosts with ephemeral disks); `lint` is currently `tsc --noEmit`; plain CSS instead of Tailwind.

## Decisions (replace/extend with your own)
1. Engine is pure TypeScript; AI is used only for intake, and is optional.
2. Fixed lever order (model change, cache, batch, commit) so lever savings sum exactly to the total.
3. Routing and downgrade are mutually exclusive per line.
4. Local JSON storage so the project needs no accounts; one file to replace for production.
5. Server renders OG tags for /report/:id so crawlers (which don't run JS) get previews.
