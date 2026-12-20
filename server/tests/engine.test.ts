import { describe, it, expect } from 'vitest';
import { analyze, analyzeLine, COMMIT_DISCOUNT } from '../src/engine/engine';
import { getModel } from '../src/engine/catalog';
import type { Line } from '../src/engine/schema';
const L = (o: Partial<Line> = {}): Line => ({ label: '', modelId: 'gpt-5', requestsPerMonth: 1000, inputTokens: 1000, outputTokens: 500, task: 'chat', quality: 'good_enough', prefixShare: 0, batchShare: 0, inferred: [], ...o });
describe('cost engine', () => {
  it('computes baseline cost from list prices', () => {
    const m = getModel('gpt-5')!;
    expect(analyzeLine(L()).stages.current).toBeCloseTo(1000 * (1000 * m.inPrice + 500 * m.outPrice) / 1e6);
  });
  it('never downgrades a must-stay-frontier line', () => {
    const r = analyzeLine(L({ quality: 'frontier' }));
    expect(r.kind).not.toBe('downgrade');
    expect(r.levers.downgrade).toBe(0);
  });
  it('downgrades to a cheaper allowed-tier model for good-enough', () => {
    const r = analyzeLine(L({ modelId: 'claude-opus' }));
    expect(r.kind).toBe('downgrade');
    expect(r.levers.downgrade).toBeGreaterThan(0);
  });
  it('caching saves only with a prefix on a caching provider', () => {
    expect(analyzeLine(L({ modelId: 'claude-sonnet', quality: 'frontier', prefixShare: 0 })).levers.caching).toBe(0);
    expect(analyzeLine(L({ modelId: 'gpt-5', quality: 'frontier', task: 'code', prefixShare: 0.8 })).levers.caching).toBeGreaterThan(0);
  });
  it('batch saves only on waitable share', () => {
    expect(analyzeLine(L({ batchShare: 0 })).levers.batch).toBe(0);
    expect(analyzeLine(L({ modelId: 'claude-opus', quality: 'frontier', task: 'code', batchShare: 0.5 })).levers.batch).toBeGreaterThan(0);
  });
  it('committed capacity is exactly 20% of remaining spend', () => {
    const r = analyzeLine(L({ batchShare: 0.4, prefixShare: 0.5 }));
    expect(r.levers.committed).toBeCloseTo(r.stages.afterBatch * COMMIT_DISCOUNT);
  });
  it('levers are not double-counted: they sum to total savings', () => {
    const lines = [L({ modelId: 'claude-opus', prefixShare: 0.7, batchShare: 0.5 }), L({ modelId: 'gpt-5', quality: 'frontier', task: 'classification', prefixShare: 0.3, batchShare: 0.8 })];
    const r = analyze(lines);
    const sum = Object.values(r.levers).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(r.monthlySavings);
    expect(r.optimised).toBeLessThanOrEqual(r.current);
  });
  it('caching is not credited on a model that was replaced', () => {
    const r = analyzeLine(L({ modelId: 'claude-opus', prefixShare: 0.9 }));
    expect(r.stages.afterCache).toBeLessThanOrEqual(r.stages.afterModel);
    expect(r.stages.afterModel).toBeLessThan(r.stages.current);
  });
});
