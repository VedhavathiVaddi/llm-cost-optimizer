import { describe, it, expect } from 'vitest';
import { localIntake } from '../src/intake/local';
const EX = 'We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.';
describe('built-in intake (no AI)', () => {
  it('extracts both lines from the assignment example', () => {
    const l = localIntake(EX);
    expect(l).toHaveLength(2);
    expect(l[0]).toMatchObject({ task: 'chat', requestsPerMonth: 40000, modelId: 'gpt-5', prefixShare: 0.6 });
    expect(l[1]).toMatchObject({ task: 'classification', requestsPerMonth: 200000, batchShare: 1 });
  });
  it('flags guessed values as inferred and not stated ones', () => {
    const l = localIntake(EX)[0];
    expect(l.inferred).toContain('inputTokens');
    expect(l.inferred).not.toContain('modelId');
  });
  it('returns nothing when there are no volumes', () => { expect(localIntake('hello there')).toEqual([]); });
});
