# Architecture
```
React (Vite) --/api/intake--> Express: rate limit -> length cap -> spend cap -> LLM -> Zod validate -> editable lines
React        --/api/analyze-> Express: Zod validate -> pure cost engine -> JSON result
/api/reports -> file store -> /report/:id (server-injected OG + Twitter tags) + /og/:id.png (SVG -> PNG via resvg)
/api/leads -> validate -> file store -> email (Resend if key, else outbox.log)
Intake: no key or any AI failure -> built-in rule-based parser (server/src/intake/local.ts)
```
Lever order: baseline -> downgrade OR routing -> caching -> batch -> 20% committed. Each lever's saving is the marginal drop at its stage, so the chart sums to the total.
Assumptions: cache hit rate 90%; routing share by task (chat 30%, classification 60%, summarisation 40%, rag 30%, code 10%, agentic 10%).
Fonts: OG text uses system fonts; add .ttf files to server/fonts for identical rendering on any host.
TODO (yours): why-this-stack, LLM cost/latency bounds (15s timeout, 1500-char cap, 10/hr/IP, $5/day), 10k reports/day plan.
