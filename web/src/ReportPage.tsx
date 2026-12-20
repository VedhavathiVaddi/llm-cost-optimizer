import { useEffect, useState } from 'react';
import Results from './Results';
import type { Res } from './types';
export default function ReportPage({ id }: { id: string }) {
  const [res, setRes] = useState<Res | null>(null), [err, setErr] = useState('');
  useEffect(() => { fetch(`/api/reports/${id}`).then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => setRes(d.result)).catch(() => setErr('Report not found')); }, [id]);
  return (<main><h1>LLM cost report</h1><p><a href="/">Analyze your own LLM costs (free)</a></p>{err && <p className="warn">{err}</p>}{res ? <Results res={res} /> : !err && <p>Loading…</p>}</main>);
}
