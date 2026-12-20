import fs from 'node:fs';
import { outboxPath } from './store';
// With RESEND_API_KEY: real email. Without: the message is written to data/outbox.log (no keys needed).
export async function sendReportEmail(to: string, url: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) { fs.appendFileSync(outboxPath(), `${new Date().toISOString()} to=${to} link=${url}\n`); return false; }
  try {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: process.env.MAIL_FROM ?? 'reports@example.com', to, subject: 'Your LLM cost report', html: `<p>Your report: <a href="${url}">${url}</a></p>` }) });
    return r.ok;
  } catch { return false; }
}
