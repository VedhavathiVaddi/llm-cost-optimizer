import { describe, it, expect } from 'vitest';
import { parseIntake } from '../src/intake/intake';
const ok = { lines: [{ label: 'bot', modelId: 'gpt-5', requestsPerMonth: 40000, inputTokens: 2000, outputTokens: 300, task: 'chat', quality: 'good_enough', prefixShare: 0.6, batchShare: 0, inferred: ['inputTokens'] }] };
describe('LLM output validation', () => {
  it('accepts valid output, including fenced JSON', () => {
    expect(parseIntake(JSON.stringify(ok)).ok).toBe(true);
    expect(parseIntake('```json\n' + JSON.stringify(ok) + '\n```').ok).toBe(true);
  });
  it('rejects non-JSON text', () => { expect(parseIntake('Sure! Here you go').ok).toBe(false); });
  it('rejects unknown models and out-of-range shares', () => {
    expect(parseIntake(JSON.stringify({ lines: [{ ...ok.lines[0], modelId: 'gpt-9000' }] })).ok).toBe(false);
    expect(parseIntake(JSON.stringify({ lines: [{ ...ok.lines[0], prefixShare: 1.5 }] })).ok).toBe(false);
  });
});
