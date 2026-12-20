import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { Line } from './engine/schema';
import type { analyze } from './engine/engine';
// File-based storage so the project runs with zero setup. Swap for Postgres/Supabase in production (see ARCHITECTURE.md).
const DIR = process.env.DATA_DIR ?? path.resolve('data');
const f = (n: string) => path.join(DIR, `${n}.json`);
function load<T>(n: string): T[] { try { return JSON.parse(fs.readFileSync(f(n), 'utf8')) as T[]; } catch { return []; } }
function save(n: string, rows: unknown[]) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(f(n), JSON.stringify(rows, null, 1)); }
export interface ReportRow { id: string; createdAt: string; lines: Line[]; result: ReturnType<typeof analyze> }
export interface LeadRow { email: string; company?: string; role?: string; spendBand?: string; reportId: string; createdAt: string }
export function saveReport(lines: Line[], result: ReportRow['result']): ReportRow {
  const row = { id: crypto.randomBytes(6).toString('base64url'), createdAt: new Date().toISOString(), lines, result };
  save('reports', [...load('reports'), row]); return row;
}
export const getReport = (id: string) => (/^[\w-]{6,20}$/.test(id) ? load<ReportRow>('reports').find((r) => r.id === id) : undefined);
export const saveLead = (l: Omit<LeadRow, 'createdAt'>) => save('leads', [...load('leads'), { ...l, createdAt: new Date().toISOString() }]);
export const outboxPath = () => { fs.mkdirSync(DIR, { recursive: true }); return path.join(DIR, 'outbox.log'); };
