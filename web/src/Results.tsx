import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { usd, type Res } from './types';
export default function Results({ res }: { res: Res }) {
  return (
    <section aria-live="polite">
        <div className="card row"><div><div className="mu">Current / month</div><div className="big">{usd(res.current)}</div></div><div><div className="mu">Optimised / month</div><div className="big">{usd(res.optimised)}</div></div><div><div className="mu">Annual savings</div><div className="big">{usd(res.annualSavings)}</div></div></div>
        {res.verdict === 'meterline' && <p className="warn">You could save over $1,000/month. Meterline's committed capacity and routing gateway can capture more of it.</p>}
        {res.verdict === 'efficient' && <p className="warn">Savings are under $50/month, so your setup is already efficient. We won't invent savings.</p>}
        <div className="card"><h2>Savings by lever (monthly)</h2><div style={{ height: 220 }}><ResponsiveContainer><BarChart data={Object.entries(res.levers).map(([name, value]) => ({ name, value: Math.round(value) }))}><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#4f46e5" /></BarChart></ResponsiveContainer></div></div>
        {res.lines.map((l, i) => <div className="card" key={i}><h2>{l.label || `Line ${i + 1}`}: {l.current.name} → {l.recommended.map((r) => `${Math.round(r.share * 100)}% ${r.name}`).join(' + ')}</h2>
          <p>{usd(l.stages.current)} → {usd(l.stages.optimised)} / month. <span className="mu">{l.reason}</span></p>
          <p className="mu">Top options: {l.topOptions.map((o) => `${o.name} (tier ${o.tier}, ${usd(o.monthlyCost)}/mo)`).join(' · ')}</p></div>)}
        <p className="mu">Prices are list prices; committed capacity assumes a flat 20% discount. Caching assumes 90% of the repeated prefix is read from cache.</p>
      </section>
  );
}
