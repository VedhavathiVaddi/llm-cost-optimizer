import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { CATALOG } from './engine/catalog';
import { LinesSchema } from './engine/schema';
import { analyze } from './engine/engine';
import { runIntake, MAX_INPUT_CHARS } from './intake/intake';
import { getReport, saveLead, saveReport } from './store';
import { sendReportEmail } from './mailer';
import { ogPng } from './og';
export const app = express();
app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 0));
app.use(cors({ origin: process.env.WEB_ORIGIN ?? true }));
app.use(express.json({ limit: '50kb' }));
const lim = (limit: number, msg: string) => rateLimit({ windowMs: 3600_000, limit, standardHeaders: true, message: { ok: false, error: msg } });
const DIST = process.env.WEB_DIST ?? path.resolve(process.cwd(), '../web/dist');
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const origin = (q: express.Request) => process.env.PUBLIC_URL ?? `${q.protocol}://${q.get('host')}`;
app.get('/api/health', (_q, r) => { r.json({ ok: true }); });
app.get('/api/models', (_q, r) => { r.json(CATALOG); });
app.post('/api/intake', lim(20, 'Too many requests, use the manual form.'), async (q, r) => {
  const p = z.object({ text: z.string().min(5).max(MAX_INPUT_CHARS) }).safeParse(q.body);
  if (!p.success) { r.status(400).json({ ok: false, error: `Description must be 5-${MAX_INPUT_CHARS} characters` }); return; }
  r.json(await runIntake(p.data.text));
});
app.post('/api/analyze', (q, r) => {
  const p = LinesSchema.safeParse(q.body);
  if (!p.success) { r.status(400).json({ error: 'Invalid workload', issues: p.error.issues }); return; }
  r.json(analyze(p.data.lines));
});
app.post('/api/reports', lim(30, 'Too many saved reports, try later.'), (q, r) => {
  const p = LinesSchema.safeParse(q.body);
  if (!p.success) { r.status(400).json({ error: 'Invalid workload' }); return; }
  const row = saveReport(p.data.lines, analyze(p.data.lines));
  r.json({ id: row.id });
});
app.get('/api/reports/:id', (q, r) => { // public: contains no email/company
  const rep = getReport(q.params.id);
  if (!rep) { r.status(404).json({ error: 'Not found' }); return; }
  r.json({ id: rep.id, lines: rep.lines, result: rep.result });
});
const LeadSchema = z.object({ reportId: z.string(), email: z.string().email().max(200), company: z.string().max(100).optional(), role: z.string().max(100).optional(), spendBand: z.enum(['<$100', '$100-$1k', '$1k-$10k', '$10k+']).optional() });
app.post('/api/leads', lim(10, 'Too many submissions, try later.'), async (q, r) => {
  const p = LeadSchema.safeParse(q.body);
  if (!p.success) { r.status(400).json({ error: 'Please enter a valid email' }); return; }
  if (!getReport(p.data.reportId)) { r.status(404).json({ error: 'Report not found' }); return; }
  saveLead(p.data);
  const emailed = await sendReportEmail(p.data.email, `${origin(q)}/report/${p.data.reportId}`);
  r.json({ ok: true, emailed });
});
app.get('/og/:id.png', (q, r) => {
  const rep = getReport(q.params.id);
  if (!rep) { r.status(404).end(); return; }
  r.type('png').set('Cache-Control', 'public, max-age=86400').send(ogPng(rep.result.annualSavings, rep.result.savingsPct));
});
app.get('/report/:id', (q, r) => {
  const rep = getReport(q.params.id);
  if (!rep) { r.status(404).send('Report not found'); return; }
  const o = origin(q), title = `Could save $${Math.round(rep.result.annualSavings).toLocaleString('en-US')}/year on LLM costs`;
  const desc = 'See the LLM cost breakdown and run your own free analysis.';
  const meta = `<title>${esc(title)}</title><meta property="og:title" content="${esc(title)}"/><meta property="og:description" content="${desc}"/><meta property="og:type" content="website"/><meta property="og:url" content="${o}/report/${rep.id}"/><meta property="og:image" content="${o}/og/${rep.id}.png"/><meta name="twitter:card" content="summary_large_image"/><meta name="twitter:title" content="${esc(title)}"/><meta name="twitter:description" content="${desc}"/><meta name="twitter:image" content="${o}/og/${rep.id}.png"/>`;
  const idx = path.join(DIST, 'index.html');
  const html = fs.existsSync(idx) ? fs.readFileSync(idx, 'utf8') : '<!doctype html><html><head></head><body><p>Run <code>cd web && npm run build</code> to view this report.</p></body></html>';
  r.type('html').send(html.replace(/<title>.*?<\/title>/, '').replace('</head>', `${meta}</head>`));
});
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get(/^\/(?!api|og).*/, (_q, r) => { r.sendFile(path.join(DIST, 'index.html')); });
}
