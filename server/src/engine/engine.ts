import { CATALOG, PROVIDERS, getModel, type ModelInfo } from './catalog';
import type { Line } from './schema';
export const COMMIT_DISCOUNT = 0.2; // assignment assumption: flat 20% off list
export const CACHE_HIT_RATE = 0.9; // assumed share of cacheable tokens that are reads
const ROUTE_SHARE: Record<Line['task'], number> = { chat: 0.3, classification: 0.6, summarisation: 0.4, rag: 0.3, code: 0.1, agentic: 0.1 };
type Plan = { model: ModelInfo; share: number }[];
const unit = (mo: ModelInfo, i: number, o: number) => (i * mo.inPrice + o * mo.outPrice) / 1e6;

function cost(plan: Plan, l: Line, f: { cache?: boolean; batch?: boolean; commit?: boolean }) {
  let total = 0;
  for (const { model, share } of plan) {
    const pr = PROVIDERS[model.provider];
    const reqs = l.requestsPerMonth * share;
    let mult = 1;
    if (f.cache && l.prefixShare > 0) {
      const p = l.prefixShare;
      mult = Math.min(1, p * (CACHE_HIT_RATE * pr.cacheRead + (1 - CACHE_HIT_RATE) * pr.cacheWrite) + (1 - p));
    }
    let c = reqs * (l.inputTokens * model.inPrice * mult + l.outputTokens * model.outPrice) / 1e6;
    if (f.batch) c *= 1 - l.batchShare * pr.batch;
    if (f.commit) c *= 1 - COMMIT_DISCOUNT;
    total += c;
  }
  return total;
}
function maxTier(l: Line) {
  let t = l.quality === 'frontier' ? 1 : l.quality === 'good_enough' ? 2 : 3;
  if ((l.task === 'code' || l.task === 'agentic') && t === 3) t = 2; // judgment, see MODEL_TIERS.md
  return t;
}
export function analyzeLine(l: Line) {
  const cur = getModel(l.modelId)!;
  const base: Plan = [{ model: cur, share: 1 }];
  const eligible = CATALOG.filter((x) => x.tier <= maxTier(l)).sort((a, b) => unit(a, l.inputTokens, l.outputTokens) - unit(b, l.inputTokens, l.outputTokens));
  let plan = base, kind: 'none' | 'downgrade' | 'routing' = 'none';
  if (l.quality === 'frontier') {
    const rt = ['classification', 'summarisation'].includes(l.task) ? 3 : 2;
    const tgt = CATALOG.filter((x) => x.tier <= rt).sort((a, b) => unit(a, l.inputTokens, l.outputTokens) - unit(b, l.inputTokens, l.outputTokens))[0];
    if (tgt && unit(tgt, l.inputTokens, l.outputTokens) < unit(cur, l.inputTokens, l.outputTokens) && tgt.id !== cur.id) {
      const s = ROUTE_SHARE[l.task];
      plan = [{ model: tgt, share: s }, { model: cur, share: 1 - s }]; kind = 'routing';
    }
  } else if (eligible[0] && unit(eligible[0], l.inputTokens, l.outputTokens) < unit(cur, l.inputTokens, l.outputTokens)) {
    plan = [{ model: eligible[0], share: 1 }]; kind = 'downgrade';
  }
  const c0 = cost(base, l, {}), c1 = cost(plan, l, {}), c2 = cost(plan, l, { cache: true });
  const c3 = cost(plan, l, { cache: true, batch: true }), c4 = cost(plan, l, { cache: true, batch: true, commit: true });
  const levers = { downgrade: kind === 'downgrade' ? c0 - c1 : 0, routing: kind === 'routing' ? c0 - c1 : 0, caching: c1 - c2, batch: c2 - c3, committed: c3 - c4 };
  const topOptions = eligible.slice(0, 3).map((x) => ({ modelId: x.id, name: x.name, tier: x.tier, inPrice: x.inPrice, outPrice: x.outPrice, monthlyCost: cost([{ model: x, share: 1 }], l, {}) }));
  const reason = kind === 'downgrade' ? `${plan[0].model.name} is in the quality tier your requirement allows and costs less per request.`
    : kind === 'routing' ? `Quality is pinned to frontier, so only ${Math.round(plan[0].share * 100)}% of easy ${l.task} requests are assumed to go to ${plan[0].model.name}.`
    : 'No cheaper model meets your quality requirement; remaining savings come from caching, batch and committed capacity.';
  return { label: l.label, current: { modelId: cur.id, name: cur.name }, recommended: plan.map((p) => ({ name: p.model.name, share: p.share })), kind, reason, stages: { current: c0, afterModel: c1, afterCache: c2, afterBatch: c3, optimised: c4 }, levers, topOptions };
}
export function analyze(lines: Line[]) {
  const per = lines.map(analyzeLine);
  const sum = (f: (x: (typeof per)[number]) => number) => per.reduce((a, x) => a + f(x), 0);
  const current = sum((x) => x.stages.current), optimised = sum((x) => x.stages.optimised);
  const savings = current - optimised;
  const levers = { downgrade: sum((x) => x.levers.downgrade), routing: sum((x) => x.levers.routing), caching: sum((x) => x.levers.caching), batch: sum((x) => x.levers.batch), committed: sum((x) => x.levers.committed) };
  const verdict = savings > 1000 ? 'meterline' : savings < 50 ? 'efficient' : 'standard';
  return { current, optimised, monthlySavings: savings, annualSavings: savings * 12, savingsPct: current ? savings / current : 0, levers, verdict, lines: per };
}
