import fs from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
// Optional: drop .ttf files into server/fonts so previews render the same on any host.
const fontDir = path.resolve(process.env.FONT_DIR ?? 'fonts');
const fontFiles = fs.existsSync(fontDir) ? fs.readdirSync(fontDir).filter((x) => x.endsWith('.ttf')).map((x) => path.join(fontDir, x)) : [];
export function ogPng(annual: number, pct: number): Buffer {
  const usd = Math.round(annual).toLocaleString('en-US');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#0f172a"/>
<text x="80" y="170" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="48" fill="#94a3b8">I could save</text>
<text x="80" y="340" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="150" font-weight="700" fill="#ffffff">$${usd}</text>
<text x="80" y="430" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="48" fill="#a5b4fc">per year on LLM API costs (${Math.round(pct * 100)}% less)</text>
<text x="80" y="560" font-family="Arial, Helvetica, DejaVu Sans, sans-serif" font-size="36" fill="#64748b">LLM Cost Optimizer</text></svg>`;
  return new Resvg(svg, { font: { loadSystemFonts: true, fontFiles } }).render().asPng();
}
