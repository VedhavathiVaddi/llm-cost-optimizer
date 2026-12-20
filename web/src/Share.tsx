import { useState, type FormEvent } from 'react';
export default function Share({ lines }: { lines: unknown[] }) {
  const [id, setId] = useState(''), [msg, setMsg] = useState(''), [f, setF] = useState({ email: '', company: '', role: '', spendBand: '' });
  const url = id ? `${location.origin}/report/${id}` : '';
  const json = { method: 'POST', headers: { 'content-type': 'application/json' } };
  async function save() {
    const r = await fetch('/api/reports', { ...json, body: JSON.stringify({ lines }) }), d = await r.json();
    if (r.ok) setId(d.id); else setMsg(d.error ?? 'Could not save the report');
  }
  async function lead(e: FormEvent) {
    e.preventDefault();
    const body = { reportId: id, email: f.email, company: f.company || undefined, role: f.role || undefined, spendBand: f.spendBand || undefined };
    const r = await fetch('/api/leads', { ...json, body: JSON.stringify(body) }), d = await r.json();
    setMsg(r.ok ? (d.emailed ? 'Done. We emailed you the link.' : 'Saved. Email sending is off in this deployment, so use the link above.') : d.error);
  }
  return (
    <section className="card"><h2>Save and share this report</h2>
      {!id ? <button className="p" onClick={save}>Create public link</button> : <>
        <p>Public link (your email and company are never shown on it): <br /><a href={url}>{url}</a> <button onClick={() => navigator.clipboard.writeText(url)}>Copy</button></p>
        <form onSubmit={lead} className="row">
          <label>Email<input type="email" required maxLength={200} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
          <label>Company (optional)<input maxLength={100} value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} /></label>
          <label>Role (optional)<input maxLength={100} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} /></label>
          <label>Monthly LLM spend<select value={f.spendBand} onChange={(e) => setF({ ...f, spendBand: e.target.value })}><option value="">-</option>{['<$100', '$100-$1k', '$1k-$10k', '$10k+'].map((b) => <option key={b}>{b}</option>)}</select></label>
          <button className="p" type="submit">Email me this report</button></form></>}
      {msg && <p role="status" className="warn">{msg}</p>}
    </section>);
}
