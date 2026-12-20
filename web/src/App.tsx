import { useEffect, useState } from 'react';
import Results from './Results';
import Share from './Share';
import type { Res } from './types';
interface Model { id: string; name: string }
interface Line { label: string; modelId: string; requestsPerMonth: number; inputTokens: number; outputTokens: number; task: string; quality: string; prefixShare: number; batchShare: number; inferred: string[] }
const blank = (): Line => ({ label: '', modelId: 'gpt-5', requestsPerMonth: 10000, inputTokens: 1000, outputTokens: 300, task: 'chat', quality: 'good_enough', prefixShare: 0, batchShare: 0, inferred: [] });
const KEY = 'lco.lines.v1';
export default function App() {
  const [models, setModels] = useState<Model[]>([]);
  const [lines, setLines] = useState<Line[]>(() => { try { return JSON.parse(localStorage.getItem(KEY) ?? '') as Line[]; } catch { return [blank()]; } });
  const [text, setText] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [res, setRes] = useState<Res | null>(null);
  useEffect(() => { fetch('/api/models').then((r) => r.json()).then(setModels).catch(() => setMsg('Could not load models')); }, []);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(lines)); }, [lines]);
  const set = (i: number, k: keyof Line, v: string | number) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, [k]: v, inferred: l.inferred.filter((f) => f !== k) } : l)));
  async function intake() {
    setBusy(true); setMsg('');
    try {
      const d = await (await fetch('/api/intake', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) })).json();
      if (d.ok) { setLines(d.lines); setMsg(`${d.source === 'ai' ? 'Extracted with AI.' : 'Extracted with the built-in parser (no AI needed).'} ${d.note ?? ''} Review the values below (orange = guessed), then calculate.`); } else setMsg(`${d.error}. Please use the manual form below.`);
    } catch { setMsg('AI intake is unavailable. Please use the manual form below.'); }
    setBusy(false);
  }
  async function calc() {
    setBusy(true); setMsg('');
    const r = await fetch('/api/analyze', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lines }) });
    if (r.ok) setRes(await r.json()); else setMsg('Please check your inputs (values out of range).');
    setBusy(false);
  }
  const num = (i: number, k: keyof Line, step = 1) => <input type="number" min={0} step={step} value={lines[i][k] as number} className={lines[i].inferred.includes(k) ? 'inf' : ''} onChange={(e) => set(i, k, Number(e.target.value))} />;
  return (
    <main>
      <h1>LLM Cost Optimizer</h1><p className="mu">Find out how much cheaper your LLM workload could be. No login.</p>
      <section className="card"><h2>Describe your workload (optional)</h2>
        <textarea rows={3} maxLength={1500} style={{ width: '100%' }} value={text} onChange={(e) => setText(e.target.value)} placeholder="We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets." />
        <button className="p" disabled={busy || text.length < 5} onClick={intake}>Extract from description</button></section>
      {msg && <p className="warn" role="status">{msg}</p>}
      {lines.map((l, i) => (
        <section className="card" key={i}><div className="row">
          <label>Label<input value={l.label} onChange={(e) => set(i, 'label', e.target.value)} /></label>
          <label>Model<select value={l.modelId} onChange={(e) => set(i, 'modelId', e.target.value)}>{models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
          <label>Requests / month{num(i, 'requestsPerMonth')}</label><label>Input tokens{num(i, 'inputTokens')}</label><label>Output tokens{num(i, 'outputTokens')}</label>
          <label>Task<select value={l.task} onChange={(e) => set(i, 'task', e.target.value)}>{['chat', 'classification', 'summarisation', 'code', 'rag', 'agentic'].map((t) => <option key={t}>{t}</option>)}</select></label>
          <label>Quality<select value={l.quality} onChange={(e) => set(i, 'quality', e.target.value)}><option value="frontier">must stay frontier</option><option value="good_enough">good enough is fine</option><option value="cheapest">cheapest that works</option></select></label>
          <label>Repeated prefix (0-1){num(i, 'prefixShare', 0.05)}</label><label>Can wait 24h (0-1){num(i, 'batchShare', 0.05)}</label>
        </div>{lines.length > 1 && <button onClick={() => setLines(lines.filter((_, j) => j !== i))}>Remove line</button>}</section>))}
      <button onClick={() => setLines([...lines, blank()])}>+ Add line</button> <button className="p" disabled={busy} onClick={calc}>Calculate savings</button>
      {res && <><Results res={res} /><Share lines={lines} /></>}
    </main>);
}
