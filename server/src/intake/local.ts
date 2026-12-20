import { LinesSchema, type Line } from '../engine/schema';
// Rule-based intake: no AI, no keys. Every value not read directly from the text is flagged "inferred".
const QTY = /(\d+(?:[.,]\d+)*)\s*([km])?\s+(?:[a-z-]+\s+){0,2}?(chats?|conversations?|requests?|tickets?|calls?|documents?|docs|emails?|queries|messages?|summar(?:y|ies)|reviews?|pages?|sessions?|prompts?|reports?|articles?|transcripts?)\b/i;
const SPLIT = /\s*(?:,|;|\.(?=\s|$)|\band\b|\bplus\b|\bthen\b)\s*/i;
const TASKS: [Line['task'], RegExp][] = [
  ['classification', /classif|\btag|label|categor|extract|triage|moderat|sentiment/i], ['summarisation', /summar|digest|tl;?dr/i],
  ['agentic', /agent|multi-step|workflow|autonomous/i], ['code', /\bcode\b|coding|copilot|pull request|\bprs?\b/i],
  ['rag', /\brag\b|retriev|knowledge|q&a|\bsearch/i], ['chat', /chat|support|\bbot\b|assistant|conversation|customer/i]];
const MODELS: [RegExp, string][] = [
  [/nano/i, 'gpt-5-nano'], [/\bmini\b/i, 'gpt-5-mini'], [/gpt|openai|chatgpt/i, 'gpt-5'], [/opus/i, 'claude-opus'], [/haiku/i, 'claude-haiku'],
  [/sonnet|claude|anthropic/i, 'claude-sonnet'], [/flash-?lite/i, 'gemini-2.5-flash-lite'], [/gemini.*pro|gemini-?2\.5-?pro/i, 'gemini-2.5-pro'], [/gemini|google/i, 'gemini-2.5-flash'],
  [/mistral.*small/i, 'mistral-small'], [/mistral.*medium/i, 'mistral-medium'], [/mistral/i, 'mistral-large'], [/deepseek/i, 'deepseek-chat'], [/llama.*8b/i, 'llama-3.1-8b'], [/llama|groq|together/i, 'llama-3.3-70b']];
const DEFAULT_TOKENS: Record<Line['task'], [number, number]> = { chat: [1500, 300], classification: [400, 20], summarisation: [3000, 400], code: [1000, 600], rag: [3000, 300], agentic: [4000, 800] };
export function localIntake(text: string): Line[] {
  const cl = text.split(SPLIT).filter(Boolean);
  const near = (i: number, offs: number[], re: RegExp) => { for (const o of offs) { const c = cl[i + o]; if (c && re.test(c)) return o; } return null; };
  const lines: Line[] = [];
  cl.forEach((c, i) => {
    const q = c.match(QTY); if (!q || lines.length >= 10) return;
    const inferred = ['inputTokens', 'outputTokens', 'prefixShare', 'batchShare'];
    let requests = parseFloat(q[1].replace(/,/g, '')) * (q[2]?.toLowerCase() === 'k' ? 1e3 : q[2]?.toLowerCase() === 'm' ? 1e6 : 1);
    if (/per day|a day|daily|each day|every day/i.test(c)) requests *= 30; else if (/per week|weekly|a week/i.test(c)) requests *= 4.3;
    let task: Line['task'] = 'chat', tOff: number | null = null;
    for (const [t, re] of TASKS) { const o = near(i, [0, -1, 1, -2], re); if (o !== null && (tOff === null || Math.abs(o) < Math.abs(tOff))) { task = t; tOff = o; } }
    if (tOff !== 0) inferred.push('task');
    let modelId = 'gpt-5', mFound = false;
    for (const src of [c, ...cl.slice(Math.max(0, i - 2), i + 2), text]) { const hit = MODELS.find(([re]) => re.test(src)); if (hit) { modelId = hit[1]; mFound = true; break; } }
    if (!mFound) inferred.push('modelId');
    const quality = /frontier|best quality|highest quality/i.test(text) ? 'frontier' : /cheapest|as cheap as/i.test(text) ? 'cheapest' : 'good_enough';
    if (!/frontier|best quality|highest quality|cheapest|as cheap as/i.test(text)) inferred.push('quality');
    const long = [-1, 0, 1].some((o) => /system prompt|long prompt|shared context|few-shot|same instructions/i.test(cl[i + o] ?? ''));
    const batch = [-1, 0].some((o) => /nightly|overnight|batch|offline|background|async|at night|daily job/i.test(cl[i + o] ?? ''));
    const [inTok, outTok] = DEFAULT_TOKENS[task];
    lines.push({ label: `${task}: ${q[0].trim().slice(0, 40)}`, modelId, requestsPerMonth: Math.round(requests), inputTokens: inTok, outputTokens: outTok, task, quality, prefixShare: long ? 0.6 : 0.3, batchShare: batch ? 1 : 0, inferred });
  });
  const r = LinesSchema.safeParse({ lines });
  return r.success ? r.data.lines : [];
}
