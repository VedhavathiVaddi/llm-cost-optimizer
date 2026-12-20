import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
let server: Server, base = '', id = '';
const line = { label: 'bot', modelId: 'claude-opus', requestsPerMonth: 50000, inputTokens: 2000, outputTokens: 400, task: 'chat', quality: 'good_enough', prefixShare: 0.5, batchShare: 0.2, inferred: [] };
const post = (p: string, b: unknown) => fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
beforeAll(async () => {
  process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'lco-')); process.env.WEB_DIST = '/nonexistent'; delete process.env.ANTHROPIC_API_KEY;
  const { app } = await import('../src/app');
  await new Promise<void>((res) => { server = app.listen(0, res); });
  base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});
afterAll(() => { server.close(); });
describe('API without any keys', () => {
  it('intake works via the built-in parser', async () => {
    const d = await (await post('/api/intake', { text: '10k chats a month on claude sonnet' })).json();
    expect(d.ok).toBe(true); expect(d.source).toBe('local');
  });
  it('saves a report, serves public JSON without private fields, OG tags and a PNG', async () => {
    id = (await (await post('/api/reports', { lines: [line] })).json()).id;
    const pub = await (await fetch(`${base}/api/reports/${id}`)).json();
    expect(JSON.stringify(pub)).not.toMatch(/email|company/i);
    const html = await (await fetch(`${base}/report/${id}`)).text();
    expect(html).toContain('og:image'); expect(html).toContain('twitter:card');
    const png = Buffer.from(await (await fetch(`${base}/og/${id}.png`)).arrayBuffer());
    expect(png.subarray(1, 4).toString()).toBe('PNG');
  });
  it('stores a lead and logs the email locally; rejects bad email', async () => {
    const ok = await (await post('/api/leads', { reportId: id, email: 'a@b.co', company: 'Acme' })).json();
    expect(ok).toEqual({ ok: true, emailed: false });
    expect((await post('/api/leads', { reportId: id, email: 'nope' })).status).toBe(400);
    expect(fs.readFileSync(path.join(process.env.DATA_DIR!, 'outbox.log'), 'utf8')).toContain(`/report/${id}`);
  });
});
