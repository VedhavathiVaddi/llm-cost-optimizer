import { LinesSchema, type Line } from '../engine/schema';
import { SYSTEM_PROMPT } from './prompt';
export const MAX_INPUT_CHARS = 1500;
export function parseIntake(raw: string): { ok: true; lines: Line[] } | { ok: false; error: string } {
  const text = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim();
  let json: unknown;
  try { json = JSON.parse(text); } catch { return { ok: false, error: 'LLM did not return valid JSON' }; }
  const r = LinesSchema.safeParse(json);
  return r.success ? { ok: true, lines: r.data.lines } : { ok: false, error: 'LLM output failed schema validation' };
}
// Hard daily spend cap. In-memory for the starter; move to a DB row for multi-instance deploys.
const CAP = Number(process.env.DAILY_CAP_USD ?? 5), RESERVE = 0.01;
let day = '', spent = 0;
export function reserveSpend(): boolean {
  const d = new Date().toISOString().slice(0, 10);
  if (d !== day) { day = d; spent = 0; }
  if (spent + RESERVE > CAP) return false;
  spent += RESERVE; return true;
}
import { localIntake } from './local';
export type IntakeResult = { ok: true; lines: Line[]; source: 'ai' | 'local'; note?: string } | { ok: false; error: string };
function local(text: string, note: string): IntakeResult {
  const lines = localIntake(text);
  return lines.length ? { ok: true, lines, source: 'local', note } : { ok: false, error: 'Could not find any request volumes in the description' };
}
// Works with no keys: without ANTHROPIC_API_KEY (or on any AI failure) the built-in parser is used.
export async function runIntake(text: string): Promise<IntakeResult> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return local(text, 'Used the built-in parser (no AI key configured).');
  if (!reserveSpend()) return local(text, 'Daily AI limit reached; used the built-in parser.');
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: ctl.signal,
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: process.env.INTAKE_MODEL ?? 'claude-haiku-4-5', max_tokens: 1200, system: SYSTEM_PROMPT, messages: [{ role: 'user', content: text }] }) });
    if (!res.ok) return local(text, `AI request failed (${res.status}); used the built-in parser.`);
    const body = (await res.json()) as { content?: { text?: string }[] };
    const r = parseIntake(body.content?.[0]?.text ?? '');
    return r.ok ? { ...r, source: 'ai' } : local(text, `${r.error}; used the built-in parser.`);
  } catch { return local(text, 'AI request timed out; used the built-in parser.'); } finally { clearTimeout(t); }
}
